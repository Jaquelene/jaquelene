import { randomUUID } from "node:crypto";
import { Context, Effect, Layer } from "effect";
import { SqlClient } from "effect/sql";
import type { CampaignSetup } from "#bridge/campaigns.ts";
import type { Chat } from "#bridge/chats.ts";
import { createDocumentLinkReplacer } from "#bridge/documents.ts";
import { type CampaignDocument, CampaignStore } from "#main/campaigns/campaign-store.ts";
import { ChatStore } from "#main/chats/chat-store.ts";
import { Chats } from "#main/chats/chats.ts";
import { createMessage } from "#main/chats/create-message.ts";
import { DocumentStore } from "#main/documents/document-store.ts";
import { runQuery } from "#main/storage/run-query.ts";

function getRole(id: string, setup: CampaignSetup): CampaignDocument["role"] {
  if (id === setup.instructionsId) return "instructions";
  return id === setup.worldId ? "world" : "linked";
}

export class Campaigns extends Context.Service<
  Campaigns,
  {
    readonly start: (title: string, setup: CampaignSetup) => Effect.Effect<Chat>;
  }
>()("@jaquelene/desktop/Campaigns") {
  static readonly layer = Layer.effect(Campaigns)(
    Effect.gen(function* () {
      const sql = yield* SqlClient.SqlClient;
      const campaignStore = yield* CampaignStore;
      const chats = yield* Chats;
      const chatStore = yield* ChatStore;
      const documentStore = yield* DocumentStore;

      return Campaigns.of({
        start: Effect.fnUntraced(function* (title, setup) {
          const { worldId, instructionsId, openingId } = setup;
          const chosenIds = [instructionsId, worldId, openingId].filter((id) => id !== null);
          const included = yield* documentStore.followLinks(chosenIds);
          const missingId = chosenIds.find(
            (chosenId) => !included.some(({ id }) => id === chosenId),
          );
          if (missingId)
            return yield* Effect.die(new Error(`Document ${missingId} does not exist`));

          const openingDocument = included.find(({ id }) => id === openingId);
          const openingText = createDocumentLinkReplacer(included)(
            openingDocument?.text ?? "",
          ).trim();
          const documents = included
            .filter((document) => document !== openingDocument)
            .map((document): CampaignDocument => ({
              ...document,
              role: getRole(document.id, setup),
            }));
          const chat: Chat = { id: randomUUID(), kind: "campaign", title, choice: null };
          const messages =
            openingText === ""
              ? []
              : [createMessage({ role: "assistant", status: "complete", text: openingText })];
          yield* chatStore
            .create(chat, messages)
            .pipe(
              Effect.andThen(campaignStore.create(chat.id, setup, documents)),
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
