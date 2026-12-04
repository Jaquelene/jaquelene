import { Effect } from "effect";
import { createDocumentLinkReplacer } from "#bridge/documents.ts";
import { CampaignStore } from "#main/campaigns/campaign-store.ts";
import { DocumentStore } from "#main/documents/document-store.ts";

export const makeCampaignBriefs = Effect.gen(function* () {
  const campaignStore = yield* CampaignStore;
  const documentStore = yield* DocumentStore;

  return Effect.fnUntraced(function* (chatId: string) {
    const replaceLinks = createDocumentLinkReplacer(yield* documentStore.list);
    const narrator = yield* campaignStore.narrator(chatId);
    return { instructions: replaceLinks(narrator?.text ?? "").trim(), replaceLinks };
  });
});
