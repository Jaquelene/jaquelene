import { randomUUID } from "node:crypto";
import type { ChatMessage } from "#bridge/chats.ts";

export function createMessage(
  fields: Pick<ChatMessage, "role" | "status" | "text"> &
    Partial<Pick<ChatMessage, "imageIds" | "knowledge" | "reusedKnowledge">>,
): ChatMessage {
  const id = randomUUID();
  return {
    imageIds: [],
    knowledge: [],
    reusedKnowledge: [],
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
