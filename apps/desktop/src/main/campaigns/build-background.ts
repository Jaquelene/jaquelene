import { getDocumentName } from "#bridge/documents.ts";
import type { CampaignDocument } from "#main/campaigns/campaign-store.ts";

export function buildBackground(
  campaignDocuments: readonly CampaignDocument[],
  replaceLinks: (text: string) => string,
) {
  return campaignDocuments
    .flatMap((document) => {
      const text = replaceLinks(document.text).trim();
      if (text === "") return [];
      if (document.role === "instructions") return text;
      return `<document name=${JSON.stringify(getDocumentName(document))}>\n${text}\n</document>`;
    })
    .join("\n\n");
}
