import { Effect, Stream } from "effect";
import type { ChildProcessSpawner } from "effect/process";
import { type ChatEvent, type ChatRequest, makeStreamChat } from "./chat.ts";
import { ClaudeError } from "./error.ts";
import { openSession } from "./session.ts";
import { checkSignedIn, type ClaudeOptions, requireExecutable } from "./setup.ts";

export type { ChatEvent, ChatMessage, ChatRequest, ChatUsage, ToolCall } from "./chat.ts";
export { ClaudeError, type ClaudeErrorReason } from "./error.ts";
export type { ToolServer } from "./session.ts";
export type { ClaudeOptions } from "./setup.ts";

const defaultModel = "default";

export interface ClaudeModel {
  readonly id: string;
  readonly name: string;
  readonly efforts: ReadonlyArray<string>;
}

export interface ClaudeClient {
  readonly isSignedIn: Effect.Effect<boolean, ClaudeError>;
  readonly listModels: Effect.Effect<ReadonlyArray<ClaudeModel>, ClaudeError>;
  readonly streamChat: (request: ChatRequest) => Stream.Stream<ChatEvent, ClaudeError>;
}

export const makeClaudeClient = Effect.fnUntraced(function* (options: ClaudeOptions) {
  const spawner = yield* Effect.context<ChildProcessSpawner.ChildProcessSpawner>();
  const streamChat = options.executable && makeStreamChat(options, options.executable);

  const listModels = Effect.gen(function* () {
    const executable = yield* requireExecutable(options);
    const probe = openSession(options, executable, { instructions: "", toolServer: null });
    const models = yield* probe.models.pipe(Effect.ensuring(probe.close));
    return models
      .filter(({ value }) => value !== defaultModel)
      .map((model) => ({
        id: model.value,
        name: model.displayName,
        efforts: model.supportedEffortLevels ?? [],
      }));
  });

  const client: ClaudeClient = {
    isSignedIn: checkSignedIn(options).pipe(Effect.provideContext(spawner)),
    listModels,
    streamChat: (request) =>
      streamChat ? streamChat(request) : Stream.fail(new ClaudeError({ reason: "NotInstalled" })),
  };
  return client;
});
