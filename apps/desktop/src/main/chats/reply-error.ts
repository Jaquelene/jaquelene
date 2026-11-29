import type { ChatError, ChatErrorReason } from "@jaquelene/openrouter/chat";
import { Data } from "effect";

const messages: Record<ChatErrorReason, string> = {
  InvalidKey: "OpenRouter doesn’t accept your key. Replace it in Settings › Providers.",
  NoCredits: "Your OpenRouter account or key is out of credits.",
  RateLimited: "You’ve sent too many messages. Wait a moment, then try again.",
  NoProvider: "No provider for this model is available with your privacy settings.",
  Unavailable: "This model is unavailable right now. Try again or choose another one.",
  TooLong: "This chat is too long for this model. Choose one with a larger context size.",
  Blocked: "This message or reply was blocked.",
  ConnectionFailed: "The connection to OpenRouter failed.",
  Failed: "OpenRouter couldn’t finish this reply.",
};

const reasonsWithDetail: ReadonlySet<ChatErrorReason> = new Set([
  "NoProvider",
  "Blocked",
  "Failed",
]);

export class ReplyError extends Data.TaggedError("ReplyError")<{ readonly message: string }> {}

export function toReplyError({ reason, detail }: ChatError) {
  const message = messages[reason];
  return new ReplyError({
    message:
      detail && reasonsWithDetail.has(reason) ? `${message} OpenRouter says: ${detail}` : message,
  });
}
