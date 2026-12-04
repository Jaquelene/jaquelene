import { mkdir } from "node:fs/promises";
import type { ChatMessage, ChatRequest } from "@jaquelene/harness";
import type { ImageGenerator } from "@jaquelene/image-generation";
import { Effect, FiberHandle, Schedule, Scope, Stream, SubscriptionRef } from "effect";
import { ChildProcessSpawner } from "effect/process";
import { type Capability, Effort, type Model, type ModelsState } from "#bridge/providers.ts";
import {
  type HarnessProvider,
  type HarnessReplyEvent,
  makeReplyError,
  type ReplyFailure,
  type RequestMessage,
} from "#main/providers/chat-provider.ts";
import { loginShellEnv } from "#main/shell-env.ts";
import { dataPath } from "#main/storage/data-file.ts";
import type { Usage } from "#main/usage/usage-store.ts";

const toolServerName = "jaquelene";
const retryInterval = "10 seconds";

interface HarnessModel {
  readonly id: string;
  readonly name: string;
  readonly efforts: ReadonlyArray<string>;
}

interface HarnessToolCall {
  readonly id: string;
  readonly server: string;
  readonly tool: string;
  readonly arguments: string;
}

type HarnessEvent =
  | { readonly _tag: "Text" | "Thinking"; readonly text: string }
  | ({ readonly _tag: "ToolStarted" } & HarnessToolCall)
  | ({
      readonly _tag: "ToolFinished";
      readonly failed: boolean;
      readonly result: unknown;
      readonly tookMs: number | null;
    } & HarnessToolCall)
  | {
      readonly _tag: "Usage";
      readonly usage: Omit<Usage, "cost"> & { readonly cost?: number | null };
    };

interface HarnessError<Reason extends string> {
  readonly reason: Reason;
  readonly detail?: string;
}

interface HarnessClient<Reason extends string> {
  readonly streamChat: (request: ChatRequest) => Stream.Stream<HarnessEvent, HarnessError<Reason>>;
}

interface HarnessSetup {
  readonly cwd: string;
  readonly env: Readonly<Record<string, string | undefined>>;
}

export interface Harness<Client extends HarnessClient<Reason>, Reason extends string> {
  readonly name: string;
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

function isHarnessMessage(
  message: RequestMessage,
): message is Extract<RequestMessage, { readonly role: ChatMessage["role"] }> {
  return message.role === "user" || message.role === "assistant";
}

function toConversation(messages: ReadonlyArray<RequestMessage>) {
  return {
    instructions: messages
      .flatMap((message) => (message.role === "system" ? [message.content] : []))
      .join("\n\n"),
    messages: messages.filter(isHarnessMessage).map((message) => ({
      role: message.role,
      text: message.content,
      images: message.role === "user" ? message.images : undefined,
    })),
  };
}

function charged<U extends { readonly cost?: number | null }>(usage: U, isIncluded: boolean) {
  return { ...usage, cost: isIncluded ? 0 : (usage.cost ?? null) };
}

function toReplyEvents(event: HarnessEvent, isIncluded: boolean): ReadonlyArray<HarnessReplyEvent> {
  switch (event._tag) {
    case "Usage":
      return [{ _tag: "Usage", usage: charged(event.usage, isIncluded) }];
    case "ToolStarted":
    case "ToolFinished": {
      if (event.server !== toolServerName) return [];
      const call = { id: event.id, name: event.tool, arguments: event.arguments };
      if (event._tag === "ToolStarted") return [{ _tag: "ToolStarted", call }];
      const { failed, result, tookMs } = event;
      return [{ _tag: "ToolFinished", call, failed, result, tookMs }];
    }
    default:
      return [event];
  }
}

export const makeHarnessProvider = <Client extends HarnessClient<Reason>, Reason extends string>(
  harness: Harness<Client, Reason>,
) =>
  Effect.gen(function* () {
    const scope = yield* Effect.scope;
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

    const load = Effect.flatMap(client, harness.models).pipe(
      Effect.map((models): ModelsState => ({ _tag: "Ready", models })),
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

    const toReplyError = ({ reason, detail }: HarnessError<Reason>) =>
      makeReplyError(
        harness.failures[reason],
        harness.name,
        harness.detailedFailures.includes(reason) ? detail : undefined,
      );

    const generator = harness.images && Effect.map(client, harness.images);
    const provider: HarnessProvider = {
      name: harness.name,
      kind: "harness",
      models: Stream.unwrap(
        FiberHandle.run(updating, keepUpdated, { onlyIfMissing: true }).pipe(
          Effect.as(SubscriptionRef.changes(state)),
        ),
      ),
      reply: ({ chatId, model, effort, messages, toolServer, session }) =>
        Stream.unwrap(
          Effect.map(Effect.all([client, isIncluded(model)]), ([{ streamChat }, included]) =>
            streamChat({
              conversation: session
                ? { id: chatId, seed: Effect.map(session.seed, toConversation) }
                : null,
              model,
              effort,
              toolServer: toolServer
                ? {
                    name: toolServerName,
                    url: toolServer.url,
                    headers: toolServer.headersFor(chatId),
                  }
                : null,
              ...toConversation(messages),
            }).pipe(
              Stream.mapError(toReplyError),
              Stream.flatMap((event) => Stream.fromIterable(toReplyEvents(event, included))),
            ),
          ),
        ),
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
