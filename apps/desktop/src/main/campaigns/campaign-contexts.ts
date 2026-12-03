import { Effect, Layer } from "effect";
import { createDocumentLinkReplacer } from "#bridge/documents.ts";
import { buildBackground } from "#main/campaigns/build-background.ts";
import { CampaignStore } from "#main/campaigns/campaign-store.ts";
import { ChatContexts } from "#main/chats/chat-contexts.ts";
import { DocumentStore } from "#main/documents/document-store.ts";

export const layerCampaignContexts = Layer.effect(ChatContexts)(
  Effect.gen(function* () {
    const campaignStore = yield* CampaignStore;
    const documentStore = yield* DocumentStore;

    return ChatContexts.of({
      get: Effect.fnUntraced(function* (chatId) {
        const campaignDocuments = yield* campaignStore.documents(chatId);
        const replaceLinks = createDocumentLinkReplacer([
          ...campaignDocuments,
          ...(yield* documentStore.list),
        ]);
        return { background: buildBackground(campaignDocuments, replaceLinks), replaceLinks };
      }),
    });
  }),
);
