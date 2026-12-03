import { Effect, Exit, Scope, Semaphore, Stream } from "effect";
import type { ChildProcessSpawner } from "effect/process";
import { type ChatEvent, type ChatRequest, makeStreamChat } from "./chat.ts";
import { connect, type Connection, type ServerOptions } from "./connection.ts";
import type { CodexError } from "./error.ts";
import { generateImage, type ImageEvent, type ImageRequest } from "./image.ts";
import type { Result } from "./protocol.ts";

export type { ChatEvent, ChatRequest } from "./chat.ts";
export type { ChatMessage, ToolServer } from "./conversations.ts";
export type { ChatUsage } from "./usage.ts";
export { CodexError, type CodexErrorReason } from "./error.ts";
export type { ImageEvent, ImageRequest } from "./image.ts";

export interface CodexModel {
  readonly id: string;
  readonly name: string;
  readonly efforts: ReadonlyArray<string>;
  readonly acceptsImages: boolean;
}

export interface CodexClient {
  readonly isSignedIn: Effect.Effect<boolean, CodexError>;
  readonly listModels: Effect.Effect<ReadonlyArray<CodexModel>, CodexError>;
  readonly streamChat: (request: ChatRequest) => Stream.Stream<ChatEvent, CodexError>;
  readonly canGenerateImages: Effect.Effect<boolean, CodexError>;
  readonly generateImage: (request: ImageRequest) => Stream.Stream<ImageEvent, CodexError>;
}

type ListedModel = Result<"model/list">["data"][number];

function toModel(model: ListedModel): CodexModel {
  return {
    id: model.model,
    name: model.displayName,
    efforts: model.supportedReasoningEfforts.map(({ reasoningEffort }) => reasoningEffort),
    acceptsImages: model.inputModalities.includes("image"),
  };
}

export const makeCodexClient = Effect.fnUntraced(function* (options: ServerOptions) {
  const scope = yield* Effect.scope;
  const spawner = yield* Effect.context<ChildProcessSpawner.ChildProcessSpawner>();
  const connecting = yield* Semaphore.make(1);
  let current: { readonly connection: Connection; readonly scope: Scope.Closeable } | undefined;

  const open = Effect.gen(function* () {
    if (current) yield* Scope.close(current.scope, Exit.succeed(undefined));
    current = undefined;
    const connectionScope = yield* Scope.fork(scope);
    const connection = yield* connect(options).pipe(
      Scope.provide(connectionScope),
      Effect.provideContext(spawner),
      Effect.onError((cause) => Scope.close(connectionScope, Exit.failCause(cause))),
    );
    current = { connection, scope: connectionScope };
    return connection;
  });

  const connection = connecting.withPermit(
    Effect.suspend(() =>
      current?.connection.isOpen() ? Effect.succeed(current.connection) : open,
    ),
  );

  const listModels = Effect.gen(function* () {
    const { request } = yield* connection;
    const models: ListedModel[] = [];
    let cursor: string | null | undefined = null;
    do {
      const page: Result<"model/list"> = yield* request("model/list", { cursor });
      models.push(...page.data);
      cursor = page.nextCursor;
    } while (cursor);
    return models.filter(({ hidden }) => !hidden).map(toModel);
  });

  const streamChat = makeStreamChat();

  const client: CodexClient = {
    isSignedIn: Effect.gen(function* () {
      const { request } = yield* connection;
      const { account } = yield* request("account/read", {});
      return account !== null;
    }),
    listModels,
    streamChat: (request) =>
      Stream.unwrap(Effect.map(connection, (opened) => streamChat(opened, request))),
    canGenerateImages: Effect.gen(function* () {
      const { request } = yield* connection;
      const { imageGeneration } = yield* request("modelProvider/capabilities/read", {});
      return imageGeneration;
    }),
    generateImage: (request) =>
      Stream.unwrap(Effect.map(connection, (opened) => generateImage(opened, request))),
  };
  return client;
});
