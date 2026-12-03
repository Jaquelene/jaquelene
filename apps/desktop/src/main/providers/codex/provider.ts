import { mkdir } from "node:fs/promises";
import {
  type ChatEvent,
  type CodexError,
  type CodexErrorReason,
  makeCodexClient,
} from "@jaquelene/codex/client";
import { Effect, Scope, Stream } from "effect";
import { ChildProcessSpawner } from "effect/process";
import { type ChatProvider, ReplyError, type ReplyEvent } from "#main/providers/chat-provider.ts";
import { toConversation } from "#main/providers/codex/conversation.ts";
import { makeCodexModels } from "#main/providers/codex/models.ts";
import { loginShellEnv } from "#main/shell-env.ts";
import { dataPath } from "#main/storage/data-file.ts";

const workingFolder = "codex";
const toolServerName = "jaquelene";

const errorMessages: Record<CodexErrorReason, string> = {
  NotInstalled: "Codex isn’t installed. Install it to use your ChatGPT plan.",
  Outdated: "This version of Codex is too old. Update it, then try again.",
  SignedOut: "Codex is signed out. Run “codex login” in Terminal, then try again.",
  UsageLimit: "You’ve reached your ChatGPT plan’s usage limit.",
  RateLimited: "You’ve sent too many messages. Wait a moment, then try again.",
  TooLong: "This campaign is too long for this model. Choose one with a larger context size.",
  Unavailable: "This model is unavailable right now. Try again or choose another one.",
  Blocked: "This message or reply was blocked.",
  Stopped: "Codex stopped unexpectedly. Try again.",
  Failed: "Codex couldn’t finish this reply.",
};

const reasonsWithDetail: ReadonlySet<CodexErrorReason> = new Set(["Blocked", "Failed"]);

function toReplyError({ reason, detail }: CodexError) {
  const message = errorMessages[reason];
  return new ReplyError({
    message: detail && reasonsWithDetail.has(reason) ? `${message} Codex says: ${detail}` : message,
  });
}

function toReplyEvents(event: ChatEvent): ReadonlyArray<ReplyEvent> {
  switch (event._tag) {
    case "Usage":
      return [{ _tag: "Usage", usage: { ...event.usage, cost: null } }];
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

export const makeCodexProvider = Effect.gen(function* () {
  const scope = yield* Effect.scope;
  const spawner = yield* ChildProcessSpawner.ChildProcessSpawner;

  const client = yield* Effect.cached(
    Effect.gen(function* () {
      const cwd = dataPath(workingFolder);
      yield* Effect.promise(() => mkdir(cwd, { recursive: true }));
      return yield* makeCodexClient({ command: "codex", cwd, env: yield* loginShellEnv });
    }).pipe(
      Scope.provide(scope),
      Effect.provideService(ChildProcessSpawner.ChildProcessSpawner, spawner),
    ),
  );

  const provider: ChatProvider = {
    name: "Codex",
    models: yield* makeCodexModels(client),
    reply: ({ chatId, model, effort, messages, tools }) =>
      Stream.unwrap(
        Effect.map(client, ({ streamChat }) =>
          streamChat({
            conversationId: chatId,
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
  };
  return provider;
});
