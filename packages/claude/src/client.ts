import type { HarnessEvent, HarnessRequest } from "@jaquelene/harness";
import { Effect, type Stream } from "effect";
import type { ChildProcessSpawner } from "effect/process";
import { makeStreamChat } from "./chat.ts";
import type { ClaudeError } from "./error.ts";
import { openSession } from "./session.ts";
import { type ClaudeAccount, type ClaudeOptions, findExecutable, readAccount } from "./setup.ts";

export { ClaudeError, type ClaudeErrorReason } from "./error.ts";
export type { ClaudeAccount, ClaudeOptions } from "./setup.ts";

const defaultModel = "default";

export interface ClaudeModel {
  readonly id: string;
  readonly name: string;
  readonly efforts: ReadonlyArray<string>;
}

export interface ClaudeClient {
  readonly account: Effect.Effect<ClaudeAccount | null, ClaudeError>;
  readonly listModels: Effect.Effect<ReadonlyArray<ClaudeModel>, ClaudeError>;
  readonly streamChat: (request: HarnessRequest) => Stream.Stream<HarnessEvent, ClaudeError>;
  readonly forget: (session: string) => Effect.Effect<void>;
}

export const makeClaudeClient = Effect.fnUntraced(function* (options: ClaudeOptions) {
  const spawner = yield* Effect.context<ChildProcessSpawner.ChildProcessSpawner>();
  const chats = makeStreamChat(options);
  yield* Effect.addFinalizer(() => chats.close);

  const listModels = Effect.gen(function* () {
    const executable = yield* findExecutable(options);
    const probe = openSession(options, executable, {
      instructions: "",
      toolServer: null,
      persists: false,
    });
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
    account: readAccount(options).pipe(Effect.provideContext(spawner)),
    listModels,
    streamChat: chats.streamChat,
    forget: chats.forget,
  };
  return client;
});
