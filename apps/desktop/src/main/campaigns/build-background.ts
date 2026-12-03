import { getDocumentName } from "#bridge/documents.ts";
import type { CampaignDocument } from "#main/campaigns/campaign-store.ts";
import { formatDocument } from "#main/documents/format-document.ts";

export function buildBackground(
  campaignDocuments: readonly CampaignDocument[],
  replaceLinks: (text: string) => string,
) {
  return campaignDocuments
    .flatMap((document) => {
      const name = getDocumentName(document);
      const text = replaceLinks(document.text).trim();
      const pc = document.role === "pc" ? [`The user plays ${name}.`] : [];
      if (text === "") return pc;
      if (document.role === "instructions") return text;
      return [...pc, formatDocument(name, text)];
    })
    .join("\n\n");
}
