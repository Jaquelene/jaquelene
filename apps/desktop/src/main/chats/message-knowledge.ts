import { Effect } from "effect";
import type { KnowledgeSnapshot } from "#bridge/chats.ts";
import { type Document, findLinkedDocumentIds, getDocumentName } from "#bridge/documents.ts";
import { DocumentStore } from "#main/documents/document-store.ts";
import { formatDocument } from "#main/documents/format-document.ts";

export function formatKnowledge(
  knowledge: ReadonlyArray<KnowledgeSnapshot>,
  replaceLinks: (text: string) => string,
) {
  return knowledge
    .flatMap(({ role, name, text }) => {
      const shownName = getDocumentName({ name });
      const body = replaceLinks(text).trim();
      const parts = body === "" ? [] : [formatDocument(shownName, body)];
      return role === "pc" ? [`The user plays ${shownName}.`, ...parts] : parts;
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
    return Effect.map(Effect.forEach(ids, documentStore.get), (documents): KnowledgeSnapshot[] =>
      documents.flatMap((document) =>
        document && !isShown(document)
          ? [{ documentId: document.id, role: null, name: document.name, text: document.text }]
          : [],
      ),
    );
  };
});
