import { Effect } from "effect";
import type { ChatMessage, KnowledgeSnapshot } from "#bridge/chats.ts";
import { type Document, findLinkedDocumentIds, getDocumentName } from "#bridge/documents.ts";
import { DocumentStore } from "#main/documents/document-store.ts";
import { formatDocument } from "#main/documents/format-document.ts";

export type MentionSnapshots = Pick<ChatMessage, "knowledge" | "reusedKnowledge">;

export function formatKnowledge(
  knowledge: ReadonlyArray<KnowledgeSnapshot>,
  replaceLinks: (text: string) => string,
) {
  return knowledge
    .flatMap(({ role, name, text }) => {
      const shownName = getDocumentName({ name });
      const body = replaceLinks(text).trim();
      const parts = body === "" ? [] : [formatDocument(shownName, body)];
      return role === "protagonist" ? [`The user plays ${shownName}.`, ...parts] : parts;
    })
    .join("\n\n");
}

export const makeMentionSnapshots = Effect.gen(function* () {
  const documentStore = yield* DocumentStore;
  return (
    text: string,
    shown: ReadonlyArray<KnowledgeSnapshot>,
    attachedIds: ReadonlyArray<string> = [],
  ) => {
    const attached = new Set(attachedIds);
    const ids = new Set(findLinkedDocumentIds(text).filter((id) => !attached.has(id)));
    const isShown = ({ id, name, text }: Document) =>
      shown.some(
        (snapshot) =>
          snapshot.documentId === id && snapshot.name === name && snapshot.text === text,
      );
    return Effect.map(Effect.forEach(ids, documentStore.get), (documents): MentionSnapshots => {
      const knowledge: KnowledgeSnapshot[] = [];
      const reusedKnowledge: KnowledgeSnapshot[] = [];
      for (const document of documents) {
        if (!document) continue;
        const { id: documentId, name, text } = document;
        (isShown(document) ? reusedKnowledge : knowledge).push({
          documentId,
          role: null,
          name,
          text,
        });
      }
      return { knowledge, reusedKnowledge };
    });
  };
});
