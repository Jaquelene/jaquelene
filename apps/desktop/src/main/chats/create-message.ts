import { randomUUID } from "node:crypto";
import type { ChatMessage } from "#bridge/chats.ts";

export function createMessage(fields: Pick<ChatMessage, "role" | "status" | "text">): ChatMessage {
  const id = randomUUID();
  return {
    ...fields,
    id,
    versionIds: [id],
    steps: [],
    error: null,
    createdAt: Date.now(),
    endedAt: null,
    waitedMs: 0,
  };
}
