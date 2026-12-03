import { randomUUID } from "node:crypto";
import { Context, Effect, Layer, Struct } from "effect";
import { SqlClient } from "effect/sql";
import type { CampaignSetup, CampaignSlot, KnowledgeRole } from "#bridge/campaigns.ts";
import type { Chat } from "#bridge/chats.ts";
import { createDocumentLinkReplacer } from "#bridge/documents.ts";
import { CampaignStore, type KnowledgeDocument } from "#main/campaigns/campaign-store.ts";
import { ChatStore } from "#main/chats/chat-store.ts";
import { Chats } from "#main/chats/chats.ts";
import { createMessage } from "#main/chats/create-message.ts";
import { DocumentStore } from "#main/documents/document-store.ts";
import { runQuery } from "#main/storage/run-query.ts";

const slotRoles = {
  worldId: "world",
  pcId: "pc",
  openingId: null,
} satisfies Record<Exclude<CampaignSlot, "narratorId">, KnowledgeRole | null>;

const slots = Struct.keys(slotRoles);

function getRole(id: string, setup: CampaignSetup): KnowledgeRole {
  const slot = slots.find((key) => setup[key] === id);
  return (slot && slotRoles[slot]) ?? "linked";
}

export class Campaigns extends Context.Service<
  Campaigns,
  {
    readonly start: (title: string, setup: CampaignSetup) => Effect.Effect<Chat>;
    readonly addKnowledge: (chatId: string, documentId: string) => Effect.Effect<void>;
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
        addKnowledge: Effect.fnUntraced(function* (chatId, documentId) {
          const presentIds = (yield* campaignStore.knowledgeSummaries(chatId)).map(({ id }) => id);
          const newDocuments = yield* documentStore.followLinks([documentId], presentIds);
          if (newDocuments.length === 0) return;
          yield* campaignStore.addKnowledge(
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
            .map((document): KnowledgeDocument => ({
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
