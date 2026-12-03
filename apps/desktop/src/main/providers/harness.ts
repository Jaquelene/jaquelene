import { mkdir } from "node:fs/promises";
import type { ImageGenerator } from "@jaquelene/image-generation";
import { Effect, FiberHandle, Schedule, Scope, Stream, SubscriptionRef } from "effect";
import { ChildProcessSpawner } from "effect/process";
import { type Capability, Effort, type Model, type ModelsState } from "#bridge/providers.ts";
import {
  type ChatProvider,
  makeReplyError,
  type ReplyEvent,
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

interface HarnessMessage {
  readonly role: "user" | "assistant";
  readonly text: string;
}

export interface HarnessRequest {
  readonly conversation: {
    readonly id: string;
    readonly seed: Effect.Effect<Pick<HarnessRequest, "instructions" | "messages">>;
  } | null;
  readonly model: string;
  readonly effort: string | null;
  readonly instructions: string;
  readonly toolServer: {
    readonly name: string;
    readonly url: string;
    readonly headers: Readonly<Record<string, string>>;
  } | null;
  readonly messages: ReadonlyArray<HarnessMessage>;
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
  readonly streamChat: (
    request: HarnessRequest,
  ) => Stream.Stream<HarnessEvent, HarnessError<Reason>>;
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
    capabilities: [...capabilities, ...reasoning, "tools", "agent"],
    efforts: supported,
  };
}

function isHarnessMessage(
  message: RequestMessage,
): message is Extract<RequestMessage, { readonly role: HarnessMessage["role"] }> {
  return message.role === "user" || message.role === "assistant";
}

function toConversation(messages: ReadonlyArray<RequestMessage>) {
  return {
    instructions: messages
      .flatMap((message) => (message.role === "system" ? [message.content] : []))
      .join("\n\n"),
    messages: messages
      .filter(isHarnessMessage)
      .map(({ role, content }) => ({ role, text: content })),
  };
}

function toReplyEvents(event: HarnessEvent): ReadonlyArray<ReplyEvent> {
  switch (event._tag) {
    case "Usage":
      return [{ _tag: "Usage", usage: { ...event.usage, cost: event.usage.cost ?? null } }];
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

    const toReplyError = ({ reason, detail }: HarnessError<Reason>) =>
      makeReplyError(
        harness.failures[reason],
        harness.name,
        harness.detailedFailures.includes(reason) ? detail : undefined,
      );

    const generator = harness.images && Effect.map(client, harness.images);
    const provider: ChatProvider = {
      name: harness.name,
      kind: "session",
      models: Stream.unwrap(
        FiberHandle.run(updating, keepUpdated, { onlyIfMissing: true }).pipe(
          Effect.as(SubscriptionRef.changes(state)),
        ),
      ),
      reply: ({ chatId, model, effort, messages, tools, session }) =>
        Stream.unwrap(
          Effect.map(client, ({ streamChat }) =>
            streamChat({
              conversation: session && {
                id: chatId,
                seed: Effect.map(session.seed, toConversation),
              },
              model,
              effort,
              toolServer: tools && {
                name: toolServerName,
                url: tools.server.url,
                headers: tools.server.headersFor(chatId),
              },
              ...toConversation(messages),
            }),
          ),
        ).pipe(
          Stream.mapError(toReplyError),
          Stream.flatMap((event) => Stream.fromIterable(toReplyEvents(event))),
        ),
      images: generator && {
        canGenerate: (model) => Effect.flatMap(generator, (images) => images.canGenerate(model)),
        generate: (request) =>
          Stream.unwrap(Effect.map(generator, (images) => images.generate(request))),
      },
    };
    return provider;
  });
