import { createContext } from "react";
import type { ChatMessage, KnowledgeSnapshot } from "#bridge/chats.ts";
import { findLinkedDocumentIds } from "#bridge/documents.ts";

export const TranscriptMessages = createContext<readonly ChatMessage[]>([]);

export function findReusedKnowledge(messages: readonly ChatMessage[], message: ChatMessage) {
  const attached = new Set(message.knowledge.map(({ documentId }) => documentId));
  const mentioned = new Set(findLinkedDocumentIds(message.text).filter((id) => !attached.has(id)));
  if (mentioned.size === 0) return [];
  const index = messages.indexOf(message);
  if (index === -1) return [];
  const earlier = messages.slice(0, index).flatMap(({ knowledge }) => knowledge);
  return Array.from(mentioned).flatMap((id): KnowledgeSnapshot[] => {
    const snapshot = earlier.findLast(({ documentId }) => documentId === id);
    return snapshot ? [snapshot] : [];
  });
}
