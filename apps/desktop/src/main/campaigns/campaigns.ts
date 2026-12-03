import { randomUUID } from "node:crypto";
import { Context, Effect, Layer, Struct } from "effect";
import { SqlClient } from "effect/sql";
import type { CampaignDocumentRole, CampaignSetup, DocumentSlot } from "#bridge/campaigns.ts";
import type { Chat } from "#bridge/chats.ts";
import { createDocumentLinkReplacer } from "#bridge/documents.ts";
import { Assets } from "#main/assets/assets.ts";
import { type CampaignDocument, CampaignStore } from "#main/campaigns/campaign-store.ts";
import { ChatStore } from "#main/chats/chat-store.ts";
import { Chats } from "#main/chats/chats.ts";
import { createMessage } from "#main/chats/create-message.ts";
import { DocumentStore } from "#main/documents/document-store.ts";
import { runQuery } from "#main/storage/run-query.ts";

const slotRoles = {
  worldId: "world",
  pcId: "pc",
  openingId: null,
} satisfies Record<DocumentSlot, CampaignDocumentRole | null>;

const slots = Struct.keys(slotRoles);

function getRole(id: string, setup: CampaignSetup): CampaignDocumentRole {
  const slot = slots.find((key) => setup[key] === id);
  return (slot && slotRoles[slot]) ?? "linked";
}

export class Campaigns extends Context.Service<
  Campaigns,
  {
    readonly start: (title: string, setup: CampaignSetup) => Effect.Effect<Chat>;
    readonly setCover: (chatId: string, assetId: string | null) => Effect.Effect<void>;
    readonly addDocument: (chatId: string, documentId: string) => Effect.Effect<void>;
  }
>()("@jaquelene/desktop/Campaigns") {
  static readonly layer = Layer.effect(Campaigns)(
    Effect.gen(function* () {
      const sql = yield* SqlClient.SqlClient;
      const assets = yield* Assets;
      const campaignStore = yield* CampaignStore;
      const chats = yield* Chats;
      const chatStore = yield* ChatStore;
      const documentStore = yield* DocumentStore;

      return Campaigns.of({
        setCover: (chatId, assetId) =>
          campaignStore
            .setCover(chatId, assetId)
            .pipe(
              Effect.andThen(assets.setReferences(chatId, assetId === null ? [] : [assetId])),
              sql.withTransaction,
              runQuery,
            ),
        addDocument: Effect.fnUntraced(function* (chatId, documentId) {
          const presentIds = (yield* campaignStore.documentSummaries(chatId)).map(({ id }) => id);
          const newDocuments = yield* documentStore.followLinks([documentId], presentIds);
          if (newDocuments.length === 0) return;
          yield* campaignStore.addDocuments(
            chatId,
            newDocuments.map((document) => ({ ...document, role: "linked" })),
          );
        }),
        start: Effect.fnUntraced(function* (title, setup) {
          const chosenIds = slots.flatMap((slot) => setup[slot] ?? []);
          const included = yield* documentStore.followLinks(chosenIds);
          const missingId = chosenIds.find(
            (chosenId) => !included.some(({ id }) => id === chosenId),
          );
          if (missingId)
            return yield* Effect.die(new Error(`Document ${missingId} does not exist`));

          const openingDocument = included.find(({ id }) => id === setup.openingId);
          const openingText = createDocumentLinkReplacer(included)(
            openingDocument?.text ?? "",
          ).trim();
          const documents = included
            .filter((document) => document !== openingDocument)
            .map((document): CampaignDocument => ({
              ...document,
              role: getRole(document.id, setup),
            }));
          const chat: Chat = {
            id: randomUUID(),
            kind: "campaign",
            title,
            choice: null,
            updatedAt: Date.now(),
          };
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
