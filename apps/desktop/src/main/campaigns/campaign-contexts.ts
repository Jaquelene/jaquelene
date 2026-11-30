import { Effect, Layer } from "effect";
import { replaceNoteLinks } from "#bridge/notes.ts";
import { buildBackground } from "#main/campaigns/build-background.ts";
import { CampaignStore } from "#main/campaigns/campaign-store.ts";
import { ChatContexts } from "#main/chats/chat-contexts.ts";
import { NoteStore } from "#main/notes/note-store.ts";

export const layerCampaignContexts = Layer.effect(ChatContexts)(
  Effect.gen(function* () {
    const campaignStore = yield* CampaignStore;
    const noteStore = yield* NoteStore;

    return ChatContexts.of({
      get: Effect.fnUntraced(function* (chatId) {
        const campaignNotes = yield* campaignStore.notes(chatId);
        const namedNotes = [...campaignNotes, ...(yield* noteStore.list)];
        return {
          background: buildBackground(campaignNotes, namedNotes),
          replaceLinks: (text) => replaceNoteLinks(text, namedNotes),
        };
      }),
    });
  }),
);
