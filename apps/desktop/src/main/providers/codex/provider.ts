import { mkdir } from "node:fs/promises";
import {
  type ChatEvent,
  type CodexError,
  type CodexErrorReason,
  makeCodexClient,
} from "@jaquelene/codex/client";
import { Effect, Scope, Stream } from "effect";
import { ChildProcessSpawner } from "effect/process";
import type { FailureReason } from "#bridge/usage.ts";
import { type ChatProvider, ReplyError, type ReplyEvent } from "#main/providers/chat-provider.ts";
import { toConversation } from "#main/providers/codex/conversation.ts";
import { makeCodexModels } from "#main/providers/codex/models.ts";
import { loginShellEnv } from "#main/shell-env.ts";
import { dataPath } from "#main/storage/data-file.ts";

const workingFolder = "codex";
const toolServerName = "jaquelene";

const errors: Record<CodexErrorReason, { reason: FailureReason; message: string }> = {
  NotInstalled: {
    reason: "setup",
    message: "Codex isn’t installed. Install it to use your ChatGPT plan.",
  },
  Outdated: {
    reason: "setup",
    message: "This version of Codex is too old. Update it, then try again.",
  },
  SignedOut: {
    reason: "setup",
    message: "Codex is signed out. Run “codex login” in Terminal, then try again.",
  },
  UsageLimit: { reason: "limit", message: "You’ve reached your ChatGPT plan’s usage limit." },
  RateLimited: {
    reason: "limit",
    message: "You’ve sent too many messages. Wait a moment, then try again.",
  },
  TooLong: {
    reason: "tooLong",
    message: "This campaign is too long for this model. Choose one with a larger context size.",
  },
  Unavailable: {
    reason: "unavailable",
    message: "This model is unavailable right now. Try again or choose another one.",
  },
  Blocked: { reason: "blocked", message: "This message or reply was blocked." },
  Stopped: { reason: "other", message: "Codex stopped unexpectedly. Try again." },
  Failed: { reason: "other", message: "Codex couldn’t finish this reply." },
};

const reasonsWithDetail: ReadonlySet<CodexErrorReason> = new Set(["Blocked", "Failed"]);

function toReplyError({ reason, detail }: CodexError) {
  const { message, ...error } = errors[reason];
  return new ReplyError({
    ...error,
    message: detail && reasonsWithDetail.has(reason) ? `${message} Codex says: ${detail}` : message,
  });
}

function toReplyEvents(event: ChatEvent): ReadonlyArray<ReplyEvent> {
  switch (event._tag) {
    case "Usage":
      return [{ _tag: "Usage", usage: { ...event.usage, cost: null } }];
    case "ToolUsed": {
      const { id, server, tool, arguments: input, failed } = event;
      if (server !== toolServerName) return [];
      return [{ _tag: "ToolUsed", call: { id, name: tool, arguments: input }, failed }];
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
