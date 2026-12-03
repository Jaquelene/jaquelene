import { getDocumentName } from "#bridge/documents.ts";
import type { KnowledgeDocument } from "#main/campaigns/campaign-store.ts";
import { formatDocument } from "#main/documents/format-document.ts";

export function buildBackground(
  instructions: string,
  knowledge: readonly KnowledgeDocument[],
  replaceLinks: (text: string) => string,
) {
  const knowledgeParts = knowledge.flatMap((document) => {
    const name = getDocumentName(document);
    const text = replaceLinks(document.text).trim();
    const body = text === "" ? [] : [formatDocument(name, text)];
    return document.role === "pc" ? [`The user plays ${name}.`, ...body] : body;
  });
  return [replaceLinks(instructions).trim(), ...knowledgeParts]
    .filter((part) => part !== "")
    .join("\n\n");
}
