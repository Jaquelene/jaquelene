import { mkdir } from "node:fs/promises";
import type { HarnessEvent, HarnessRequest, HarnessUsage } from "@jaquelene/harness";
import type { ImageGenerator } from "@jaquelene/image-generation";
import { Effect, FiberHandle, Schedule, Scope, Stream, SubscriptionRef } from "effect";
import { ChildProcessSpawner } from "effect/process";
import {
  type Capability,
  Effort,
  type Model,
  type ModelsState,
  type ProviderId,
  providerNames,
} from "#bridge/providers.ts";
import {
  type ChatProvider,
  makeReplyError,
  type ReplyEvent,
  type ReplyFailure,
} from "#main/providers/chat-provider.ts";
import { toHarnessRequest, toReplyEvents } from "#main/providers/harness-reply.ts";
import { recordUsage, usageTarget } from "#main/providers/record-usage.ts";
import { loginShellEnv } from "#main/shell-env.ts";
import { dataPath } from "#main/storage/data-file.ts";
import { UsageStore } from "#main/usage/usage-store.ts";

const retryInterval = "10 seconds";

interface HarnessModel {
  readonly id: string;
  readonly name: string;
  readonly efforts: ReadonlyArray<string>;
}

interface HarnessError<Reason extends string> {
  readonly reason: Reason;
  readonly detail?: string;
}

interface HarnessClient<Reason extends string> {
  readonly streamChat: (
    request: HarnessRequest,
  ) => Stream.Stream<HarnessEvent, HarnessError<Reason>>;
  readonly forget: (session: string) => Effect.Effect<void>;
}

interface HarnessSetup {
  readonly cwd: string;
  readonly env: Readonly<Record<string, string | undefined>>;
}

export interface Harness<Client extends HarnessClient<Reason>, Reason extends string> {
  readonly id: ProviderId;
  readonly folder: string;
  readonly connect: (
    setup: HarnessSetup,
  ) => Effect.Effect<Client, never, Scope.Scope | ChildProcessSpawner.ChildProcessSpawner>;
  readonly models: (client: Client) => Effect.Effect<ReadonlyArray<Model>, HarnessError<Reason>>;
  readonly modelActions: Partial<Record<NoInfer<Reason>, string>>;
  readonly failures: Record<NoInfer<Reason>, ReplyFailure>;
  readonly detailedFailures: ReadonlyArray<NoInfer<Reason>>;
  readonly images?: (client: Client) => ImageGenerator;
}

export function toHarnessModel(
  { id, name, efforts }: HarnessModel,
  { maker, pricing, capabilities }: Pick<Model, "maker" | "pricing" | "capabilities">,
): Model {
  const supported = Effort.literals.filter((effort) => efforts.includes(effort));
  const reasoning: ReadonlyArray<Capability> = supported.length > 0 ? ["reasoning"] : [];
  return {
    id,
    maker,
    name,
    contextLength: null,
    pricing,
    capabilities: [...capabilities, ...reasoning, "tools"],
    efforts: supported,
  };
}

function charged<U extends Pick<HarnessUsage, "cost">>(usage: U, isIncluded: boolean): U {
  return isIncluded ? { ...usage, cost: 0 } : usage;
}

function chargedEvent(event: ReplyEvent, isIncluded: boolean): ReplyEvent {
  return event._tag === "Usage" ? { ...event, usage: charged(event.usage, isIncluded) } : event;
}

export const makeHarnessProvider = <Client extends HarnessClient<Reason>, Reason extends string>(
  harness: Harness<Client, Reason>,
) =>
  Effect.gen(function* () {
    const scope = yield* Effect.scope;
    const usageStore = yield* UsageStore;
    const spawner = yield* ChildProcessSpawner.ChildProcessSpawner;
    const updating = yield* FiberHandle.make();
    const state = yield* SubscriptionRef.make<ModelsState>({ _tag: "Loading" });

    const client = yield* Effect.cached(
      Effect.gen(function* () {
        const cwd = dataPath(harness.folder);
        yield* Effect.promise(() => mkdir(cwd, { recursive: true }));
        return yield* harness.connect({ cwd, env: yield* loginShellEnv });
      }).pipe(
        Scope.provide(scope),
        Effect.provideService(ChildProcessSpawner.ChildProcessSpawner, spawner),
      ),
    );

    const withWindows = (models: ReadonlyArray<Model>, windows: ReadonlyMap<string, number>) =>
      models.map((model) => ({
        ...model,
        contextLength: windows.get(model.id) ?? model.contextLength,
      }));

    const load = Effect.all([
      Effect.flatMap(client, harness.models),
      usageStore.contextWindows(harness.id),
    ]).pipe(
      Effect.map(([models, windows]): ModelsState => ({
        _tag: "Ready",
        models: withWindows(models, windows),
      })),
      Effect.catch(({ reason }) => {
        const message = harness.modelActions[reason];
        return Effect.succeed<ModelsState>(
          message ? { _tag: "ActionNeeded", message } : { _tag: "Failed" },
        );
      }),
    );

    const keepUpdated = load.pipe(
      Effect.tap((loaded) => SubscriptionRef.set(state, loaded)),
      Effect.repeat({
        schedule: Schedule.spaced(retryInterval),
        while: (loaded) => loaded._tag !== "Ready",
      }),
    );

    const isIncluded = (model: string) =>
      Effect.map(
        SubscriptionRef.get(state),
        (loaded) =>
          loaded._tag === "Ready" &&
          loaded.models.some(({ id, pricing }) => id === model && pricing._tag === "Subscription"),
      );

    const learnWindow = (model: string, tokens: number) =>
      Effect.flatMap(SubscriptionRef.get(state), (loaded) =>
        loaded._tag === "Ready" &&
        loaded.models.some(({ id, contextLength }) => id === model && contextLength !== tokens)
          ? SubscriptionRef.set(state, {
              ...loaded,
              models: withWindows(loaded.models, new Map([[model, tokens]])),
            })
          : Effect.void,
      );

    const toReplyError = ({ reason, detail }: HarnessError<Reason>) =>
      makeReplyError(
        harness.failures[reason],
        providerNames[harness.id],
        harness.detailedFailures.includes(reason) ? detail : undefined,
      );

    const generator = harness.images && Effect.map(client, harness.images);
    const provider: ChatProvider = {
      name: providerNames[harness.id],
      models: Stream.unwrap(
        FiberHandle.run(updating, keepUpdated, { onlyIfMissing: true }).pipe(
          Effect.as(SubscriptionRef.changes(state)),
        ),
      ),
      reply: (request) =>
        recordUsage(
          usageStore,
          usageTarget(harness.id, request, null),
          Stream.unwrap(
            Effect.map(
              Effect.all([client, isIncluded(request.model)]),
              ([{ streamChat }, included]) =>
                streamChat(toHarnessRequest(request)).pipe(
                  Stream.mapError(toReplyError),
                  Stream.map(toReplyEvents),
                  Stream.flattenIterable,
                  Stream.map((event) => chargedEvent(event, included)),
                  Stream.tap((event) =>
                    event._tag === "ContextWindow"
                      ? learnWindow(request.model, event.tokens)
                      : Effect.void,
                  ),
                ),
            ),
          ),
        ),
      forget: (session) => Effect.flatMap(client, (connected) => connected.forget(session)),
      images: generator && {
        canGenerate: (model) => Effect.flatMap(generator, (images) => images.canGenerate(model)),
        generate: (request) =>
          Stream.unwrap(
            Effect.map(Effect.all([generator, isIncluded(request.model)]), ([images, included]) =>
              images
                .generate(request)
                .pipe(
                  Stream.map((event) =>
                    event._tag === "Usage"
                      ? { ...event, usage: charged(event.usage, included) }
                      : event,
                  ),
                ),
            ),
          ),
      },
    };
    return provider;
  });
