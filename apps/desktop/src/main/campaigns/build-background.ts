import { getDocumentName } from "#bridge/documents.ts";
import type { CampaignDocument } from "#main/campaigns/campaign-store.ts";
import { formatDocument } from "#main/documents/format-document.ts";

export function describePlayer(name: string) {
  return `The user plays ${name}.`;
}

export function buildBackground(
  campaignDocuments: readonly CampaignDocument[],
  replaceLinks: (text: string) => string,
) {
  return campaignDocuments
    .flatMap((document) => {
      const name = getDocumentName(document);
      const text = replaceLinks(document.text).trim();
      const body =
        text === "" ? [] : [document.role === "instructions" ? text : formatDocument(name, text)];
      return document.role === "pc" ? [describePlayer(name), ...body] : body;
    })
    .join("\n\n");
}
