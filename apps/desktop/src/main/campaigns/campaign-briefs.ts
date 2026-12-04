import { Effect } from "effect";
import { modelRules } from "#bridge/chats.ts";
import { createDocumentLinkReplacer } from "#bridge/documents.ts";
import { CampaignStore } from "#main/campaigns/campaign-store.ts";
import type { ChatBrief } from "#main/chats/chat-briefs.ts";
import { DocumentStore } from "#main/documents/document-store.ts";

export const makeCampaignBriefs = Effect.gen(function* () {
  const campaignStore = yield* CampaignStore;
  const documentStore = yield* DocumentStore;

  return Effect.fnUntraced(function* (chatId: string) {
    const replaceLinks = createDocumentLinkReplacer(yield* documentStore.list);
    const narrator = yield* campaignStore.narrator(chatId);
    return {
      providers: modelRules.campaign.providers,
      showsCompactionInReply: false,
      instructions: replaceLinks(narrator?.text ?? "").trim(),
      replaceLinks,
    } satisfies ChatBrief;
  });
});
