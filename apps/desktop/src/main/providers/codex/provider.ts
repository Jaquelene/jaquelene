import { mkdir } from "node:fs/promises";
import {
  CodexError,
  type CodexErrorReason,
  type CodexModel,
  makeCodexClient,
} from "@jaquelene/codex/client";
import { Effect, Scope, Stream } from "effect";
import { ChildProcessSpawner } from "effect/process";
import type { Capability } from "#bridge/providers.ts";
import { type ReplyFailure, sharedFailures } from "#main/providers/chat-provider.ts";
import { makeHarnessProvider, toHarnessModel } from "#main/providers/harness.ts";
import { loginShellEnv } from "#main/shell-env.ts";
import { dataPath } from "#main/storage/data-file.ts";

const workingFolder = "codex";

const modelActions: Partial<Record<CodexErrorReason, string>> = {
  NotInstalled: "Install Codex to use your ChatGPT plan",
  Outdated: "Update Codex to use its models",
  SignedOut: "Sign in to Codex by running “codex login” in Terminal",
};

const failures: Record<CodexErrorReason, ReplyFailure> = {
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
  RateLimited: sharedFailures.rateLimited,
  TooLong: sharedFailures.tooLong,
  Unavailable: sharedFailures.unavailable,
  Blocked: sharedFailures.blocked,
  Stopped: { reason: "other", message: "Codex stopped unexpectedly. Try again." },
  Failed: { reason: "other", message: "Codex couldn’t finish this reply." },
};

function toModel(model: CodexModel) {
  const vision: ReadonlyArray<Capability> = model.acceptsImages ? ["vision"] : [];
  return toHarnessModel(model, {
    maker: { id: "openai", name: "OpenAI" },
    pricing: { _tag: "Subscription" },
    capabilities: [...vision, "imageGeneration"],
  });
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

  return yield* makeHarnessProvider({
    name: "Codex",
    models: Effect.gen(function* () {
      const { isSignedIn, listModels } = yield* client;
      if (!(yield* isSignedIn)) return yield* new CodexError({ reason: "SignedOut" });
      return (yield* listModels).map(toModel);
    }),
    modelActions,
    failures,
    detailedFailures: ["Blocked", "Failed"],
    streamChat: (request) =>
      Stream.unwrap(Effect.map(client, ({ streamChat }) => streamChat(request))),
  });
});
