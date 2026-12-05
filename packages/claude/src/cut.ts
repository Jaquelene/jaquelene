import {
  deleteSession,
  forkSession,
  getSessionMessages,
  type SessionMessage,
} from "@anthropic-ai/claude-agent-sdk";
import { Effect } from "effect";
import { ClaudeError } from "./error.ts";

function isPrompt({ type, parent_tool_use_id, message }: SessionMessage) {
  if (type !== "user" || parent_tool_use_id !== null) return false;
  const content =
    typeof message === "object" && message !== null && "content" in message
      ? message.content
      : undefined;
  return !(
    Array.isArray(content) &&
    content.some((block) => typeof block === "object" && block?.type === "tool_result")
  );
}

export function cutSession(dir: string, session: string, drop: number) {
  return Effect.tryPromise({
    try: async () => {
      const messages = await getSessionMessages(session, { dir });
      const prompts = messages.flatMap((message, index) => (isPrompt(message) ? [index] : []));
      const firstDropped = prompts.length >= drop ? prompts.at(-drop) : undefined;
      const end = firstDropped === undefined ? undefined : messages[firstDropped - 1];
      if (!end) throw new Error("The session has no turn to cut back to.");
      const { sessionId } = await forkSession(session, { dir, upToMessageId: end.uuid });
      await deleteSession(session, { dir }).catch(() => {});
      return sessionId;
    },
    catch: (cause) => new ClaudeError({ reason: "Failed", detail: String(cause) }),
  });
}
