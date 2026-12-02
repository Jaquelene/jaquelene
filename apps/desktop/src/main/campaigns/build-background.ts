import { getDocumentName, type DocumentSummary, replaceDocumentLinks } from "#bridge/documents.ts";
import type { CampaignDocument } from "#main/campaigns/campaign-store.ts";

export function buildBackground(
  campaignDocuments: readonly CampaignDocument[],
  namedDocuments: readonly DocumentSummary[],
) {
  return campaignDocuments
    .flatMap((document) => {
      const text = replaceDocumentLinks(document.text, namedDocuments).trim();
      if (text === "") return [];
      if (document.role === "instructions") return text;
      return `<document name=${JSON.stringify(getDocumentName(document))}>\n${text}\n</document>`;
    })
    .join("\n\n");
}
