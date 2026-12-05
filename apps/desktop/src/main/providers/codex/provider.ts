import {
  CodexError,
  type CodexErrorReason,
  type CodexModel,
  makeCodexClient,
} from "@jaquelene/codex/client";
import { makeCodexImageGenerator } from "@jaquelene/image-generation/codex";
import { Effect } from "effect";
import { type Capability, providerNames } from "#bridge/providers.ts";
import { type ReplyFailure, sharedFailures } from "#main/providers/chat-provider.ts";
import { makeHarnessProvider, toHarnessModel } from "#main/providers/harness.ts";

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

function toModel(model: CodexModel, makesImages: boolean) {
  const capabilities: Capability[] = [];
  if (model.acceptsImages) capabilities.push("vision");
  if (makesImages) capabilities.push("imageGeneration");
  return toHarnessModel(model, {
    maker: { id: "openai", name: "OpenAI" },
    pricing: { _tag: "Subscription" },
    capabilities,
  });
}

export const makeCodexProvider = makeHarnessProvider({
  name: providerNames.codex,
  folder: "codex",
  connect: ({ cwd, env }) => makeCodexClient({ command: "codex", cwd, env }),
  models: ({ isSignedIn, listModels, canGenerateImages }) =>
    Effect.gen(function* () {
      if (!(yield* isSignedIn)) return yield* new CodexError({ reason: "SignedOut" });
      const [models, makesImages] = yield* Effect.all([listModels, canGenerateImages]);
      return models.map((model) => toModel(model, makesImages));
    }),
  modelActions,
  failures,
  detailedFailures: ["Blocked", "Failed"],
  images: makeCodexImageGenerator,
});
