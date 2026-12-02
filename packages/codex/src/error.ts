import { Data } from "effect";
import type { TurnError } from "./protocol.ts";

export type CodexErrorReason =
  | "NotInstalled"
  | "Outdated"
  | "SignedOut"
  | "UsageLimit"
  | "RateLimited"
  | "TooLong"
  | "Unavailable"
  | "Blocked"
  | "Stopped"
  | "Failed";

export class CodexError extends Data.TaggedError("CodexError")<{
  readonly reason: CodexErrorReason;
  readonly detail?: string;
}> {}

const reasonsByCode: Partial<Record<string, CodexErrorReason>> = {
  unauthorized: "SignedOut",
  contextWindowExceeded: "TooLong",
  usageLimitExceeded: "UsageLimit",
  sessionBudgetExceeded: "UsageLimit",
  rateLimitExceeded: "RateLimited",
  serverOverloaded: "Unavailable",
  internalServerError: "Unavailable",
  policyCapacityUnavailable: "Unavailable",
  httpConnectionFailed: "Unavailable",
  responseStreamConnectionFailed: "Unavailable",
  responseStreamDisconnected: "Unavailable",
  responseTooManyFailedAttempts: "Unavailable",
  cyberPolicy: "Blocked",
  bioPolicy: "Blocked",
  misalignmentPolicyViolation: "Blocked",
};

function codeOf(info: unknown) {
  if (typeof info === "string") return info;
  if (info && typeof info === "object") return Object.keys(info)[0];
  return undefined;
}

export function fromTurnError({ message, codexErrorInfo }: TurnError) {
  return new CodexError({
    reason: reasonsByCode[codeOf(codexErrorInfo) ?? ""] ?? "Failed",
    detail: message,
  });
}
