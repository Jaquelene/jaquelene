import { ClaudeError, type ClaudeErrorReason, makeClaudeClient } from "@jaquelene/claude/client";
import { Effect } from "effect";
import { type Pricing, providerNames } from "#bridge/providers.ts";
import { type ReplyFailure, sharedFailures } from "#main/providers/chat-provider.ts";
import { makeHarnessProvider, toHarnessModel } from "#main/providers/harness.ts";

const modelActions: Partial<Record<ClaudeErrorReason, string>> = {
  NotInstalled: "Install Claude Code to use your Claude plan or API key",
  Outdated: "Update Claude Code to use its models",
  SignedOut: "Sign in to Claude Code by running “claude auth login” in Terminal",
};

const failures: Record<ClaudeErrorReason, ReplyFailure> = {
  NotInstalled: {
    reason: "setup",
    message: "Claude Code isn’t installed. Install it to use your Claude plan or API key.",
  },
  Outdated: {
    reason: "setup",
    message: "This version of Claude Code is too old. Update it, then try again.",
  },
  SignedOut: {
    reason: "setup",
    message: "Claude Code is signed out. Run “claude auth login” in Terminal, then try again.",
  },
  UsageLimit: { reason: "limit", message: "You’ve reached your Claude usage limit." },
  RateLimited: sharedFailures.rateLimited,
  TooLong: sharedFailures.tooLong,
  Unavailable: sharedFailures.unavailable,
  Stopped: { reason: "other", message: "Claude Code stopped unexpectedly. Try again." },
  Failed: { reason: "other", message: "Claude Code couldn’t finish this reply." },
};

export const makeClaudeProvider = makeHarnessProvider({
  name: providerNames.claude,
  folder: "claude",
  connect: makeClaudeClient,
  models: ({ account, listModels }) =>
    Effect.gen(function* () {
      const signedIn = yield* account;
      if (!signedIn) return yield* new ClaudeError({ reason: "SignedOut" });
      const pricing: Pricing = { _tag: signedIn.isOnPlan ? "Subscription" : "PayPerUse" };
      return (yield* listModels).map((model) =>
        toHarnessModel(model, {
          maker: { id: "anthropic", name: "Anthropic" },
          pricing,
          capabilities: ["vision"],
        }),
      );
    }),
  modelActions,
  failures,
  detailedFailures: ["Failed"],
});
