import { getDocumentName } from "#bridge/documents.ts";
import type { CampaignDocument } from "#main/campaigns/campaign-store.ts";
import { formatDocument } from "#main/documents/format-document.ts";

export function buildBackground(
  instructions: string,
  campaignDocuments: readonly CampaignDocument[],
  replaceLinks: (text: string) => string,
) {
  const knowledge = campaignDocuments.flatMap((document) => {
    const name = getDocumentName(document);
    const text = replaceLinks(document.text).trim();
    const body = text === "" ? [] : [formatDocument(name, text)];
    return document.role === "pc" ? [`The user plays ${name}.`, ...body] : body;
  });
  return [replaceLinks(instructions).trim(), ...knowledge]
    .filter((part) => part !== "")
    .join("\n\n");
}
