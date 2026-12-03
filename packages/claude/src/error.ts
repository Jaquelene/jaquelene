import type { SDKAssistantMessageError } from "@anthropic-ai/claude-agent-sdk";
import { Data } from "effect";

export type ClaudeErrorReason =
  | "NotInstalled"
  | "Outdated"
  | "SignedOut"
  | "UsageLimit"
  | "RateLimited"
  | "TooLong"
  | "Unavailable"
  | "Stopped"
  | "Failed";

export class ClaudeError extends Data.TaggedError("ClaudeError")<{
  readonly reason: ClaudeErrorReason;
  readonly detail?: string;
}> {}

const reasonsByError: Partial<Record<SDKAssistantMessageError, ClaudeErrorReason>> = {
  authentication_failed: "SignedOut",
  oauth_org_not_allowed: "SignedOut",
  account_on_hold: "SignedOut",
  verification_required: "SignedOut",
  billing_error: "UsageLimit",
  rate_limit: "RateLimited",
  overloaded: "Unavailable",
  server_error: "Unavailable",
  model_not_found: "Unavailable",
};

export function fromAssistantError(error: SDKAssistantMessageError, detail?: string) {
  return new ClaudeError({ reason: reasonsByError[error] ?? "Failed", detail });
}
