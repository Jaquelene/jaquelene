import { Effect, Layer } from "effect";
import { replaceEntryLinks } from "#bridge/entries.ts";
import { buildBackground } from "#main/campaigns/build-background.ts";
import { CampaignStore } from "#main/campaigns/campaign-store.ts";
import { ChatContexts } from "#main/chats/chat-contexts.ts";
import { EntryStore } from "#main/entries/entry-store.ts";

export const layerCampaignContexts = Layer.effect(ChatContexts)(
  Effect.gen(function* () {
    const campaignStore = yield* CampaignStore;
    const entryStore = yield* EntryStore;

    return ChatContexts.of({
      get: Effect.fnUntraced(function* (chatId) {
        const campaignEntries = yield* campaignStore.entries(chatId);
        const namedEntries = [...campaignEntries, ...(yield* entryStore.list)];
        return {
          background: buildBackground(campaignEntries, namedEntries),
          replaceLinks: (text) => replaceEntryLinks(text, namedEntries),
        };
      }),
    });
  }),
);
