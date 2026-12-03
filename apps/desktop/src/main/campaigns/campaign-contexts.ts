import { Effect } from "effect";
import { createDocumentLinkReplacer } from "#bridge/documents.ts";
import { buildBackground } from "#main/campaigns/build-background.ts";
import { CampaignStore } from "#main/campaigns/campaign-store.ts";
import { DocumentStore } from "#main/documents/document-store.ts";

export const makeCampaignContexts = Effect.gen(function* () {
  const campaignStore = yield* CampaignStore;
  const documentStore = yield* DocumentStore;

  return Effect.fnUntraced(function* (chatId: string) {
    const knowledge = yield* campaignStore.knowledge(chatId);
    const replaceLinks = createDocumentLinkReplacer([...knowledge, ...(yield* documentStore.list)]);
    const narrator = yield* campaignStore.narrator(chatId);
    return {
      background: buildBackground(narrator?.text ?? "", knowledge, replaceLinks),
      replaceLinks,
    };
  });
});
