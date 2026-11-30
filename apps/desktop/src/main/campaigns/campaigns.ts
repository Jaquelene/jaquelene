import { randomUUID } from "node:crypto";
import { Context, Effect, Layer } from "effect";
import { SqlClient } from "effect/sql";
import type { CampaignPreview, CampaignSetup } from "#bridge/campaigns.ts";
import type { Chat } from "#bridge/chats.ts";
import { getNoteName, replaceNoteLinks } from "#bridge/notes.ts";
import { buildBackground } from "#main/campaigns/build-background.ts";
import { type CampaignNote, CampaignStore } from "#main/campaigns/campaign-store.ts";
import { ChatStore } from "#main/chats/chat-store.ts";
import { Chats } from "#main/chats/chats.ts";
import { createMessage } from "#main/chats/create-message.ts";
import { NoteStore } from "#main/notes/note-store.ts";
import { runQuery } from "#main/storage/run-query.ts";

function getRole(id: string, setup: CampaignSetup): CampaignNote["role"] {
  if (id === setup.instructionsId) return "instructions";
  return id === setup.premiseId ? "premise" : "linked";
}

export class Campaigns extends Context.Service<
  Campaigns,
  {
    readonly preview: (setup: CampaignSetup) => Effect.Effect<CampaignPreview>;
    readonly start: (setup: CampaignSetup) => Effect.Effect<Chat>;
  }
>()("@jaquelene/desktop/Campaigns") {
  static readonly layer = Layer.effect(Campaigns)(
    Effect.gen(function* () {
      const sql = yield* SqlClient.SqlClient;
      const campaignStore = yield* CampaignStore;
      const chats = yield* Chats;
      const chatStore = yield* ChatStore;
      const noteStore = yield* NoteStore;

      const prepare = Effect.fnUntraced(function* (setup: CampaignSetup) {
        const { premiseId, instructionsId, firstSceneId } = setup;
        const startIds = [instructionsId, premiseId, firstSceneId].filter((id) => id !== null);
        const included = yield* noteStore.followLinks(startIds);
        const premise = included.find(({ id }) => id === premiseId);
        if (!premise) return yield* Effect.die(new Error(`Note ${premiseId} does not exist`));

        const firstScene = included.find(({ id }) => id === firstSceneId);
        const notes = included
          .filter((note) => note !== firstScene)
          .map((note): CampaignNote => ({ ...note, role: getRole(note.id, setup) }));

        return {
          title: getNoteName(premise),
          notes,
          background: buildBackground(notes, included),
          opening: replaceNoteLinks(firstScene?.text ?? "", included).trim(),
        };
      });

      return Campaigns.of({
        preview: Effect.fnUntraced(function* (setup) {
          const { notes, background, opening } = yield* prepare(setup);
          return { notes, characterCount: background.length + opening.length };
        }),
        start: Effect.fnUntraced(function* (setup) {
          const { title, notes, opening } = yield* prepare(setup);
          const chat: Chat = { id: randomUUID(), title, choice: null };
          const messages =
            opening === ""
              ? []
              : [createMessage({ role: "assistant", status: "complete", text: opening })];
          yield* chatStore
            .create(chat, messages)
            .pipe(
              Effect.andThen(campaignStore.create(chat.id, setup, notes)),
              sql.withTransaction,
              runQuery,
            );
          yield* chats.refresh;
          return chat;
        }, Effect.uninterruptible),
      });
    }),
  );
}
