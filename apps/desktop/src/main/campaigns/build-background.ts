import { getDocumentName } from "#bridge/documents.ts";
import type { CampaignDocument } from "#main/campaigns/campaign-store.ts";
import { formatDocument } from "#main/documents/format-document.ts";

export function buildBackground(
  campaignDocuments: readonly CampaignDocument[],
  replaceLinks: (text: string) => string,
) {
  return campaignDocuments
    .flatMap((document) => {
      const text = replaceLinks(document.text).trim();
      if (text === "") return [];
      if (document.role === "instructions") return text;
      return formatDocument(getDocumentName(document), text);
    })
    .join("\n\n");
}
