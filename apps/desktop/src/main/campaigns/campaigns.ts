import { randomUUID } from "node:crypto";
import { Context, Effect, Layer, Stream, Struct } from "effect";
import { SqlClient } from "effect/sql";
import type { CampaignScenarios } from "#bridge/campaigns.ts";
import type { Chat, KnowledgeRole, KnowledgeSnapshot } from "#bridge/chats.ts";
import { createDocumentLinkReplacer } from "#bridge/documents.ts";
import { getScenarioTitle, type ScenarioPieceKey } from "#bridge/scenarios.ts";
import { CampaignStore } from "#main/campaigns/campaign-store.ts";
import { ChatStore } from "#main/chats/chat-store.ts";
import { Chats } from "#main/chats/chats.ts";
import { createMessage } from "#main/chats/create-message.ts";
import { DocumentStore } from "#main/documents/document-store.ts";
import { idSetChanges } from "#main/id-set-changes.ts";
import { ScenarioStore } from "#main/scenarios/scenario-store.ts";
import { runQuery } from "#main/storage/run-query.ts";

const knowledgePieces = {
  worldId: "world",
  protagonistId: "protagonist",
} satisfies Partial<Record<ScenarioPieceKey, KnowledgeRole>>;

const excerptLength = 160;

function excerptOf(text: string) {
  const paragraph = text
    .split(/\n\s*\n/)
    .map((part) => part.replace(/[*_#>`]/g, "").trim())
    .findLast((part) => part !== "");
  if (!paragraph) return null;
  if (paragraph.length <= excerptLength) return paragraph;
  const tail = paragraph.slice(-excerptLength);
  return `…${tail.slice(tail.indexOf(" ") + 1)}`;
}

export class Campaigns extends Context.Service<
  Campaigns,
  {
    readonly play: (scenarioId: string) => Effect.Effect<Chat>;
    readonly scenarioIds: Stream.Stream<CampaignScenarios>;
    readonly excerpt: (chatId: string) => Effect.Effect<string | null>;
  }
>()("@jaquelene/desktop/Campaigns") {
  static readonly layer = Layer.effect(Campaigns)(
    Effect.gen(function* () {
      const sql = yield* SqlClient.SqlClient;
      const campaignStore = yield* CampaignStore;
      const chats = yield* Chats;
      const chatStore = yield* ChatStore;
      const documentStore = yield* DocumentStore;
      const scenarioStore = yield* ScenarioStore;

      const getPiece = (id: string | null) =>
        id === null ? Effect.succeed(null) : documentStore.get(id);

      return Campaigns.of({
        scenarioIds: Stream.merge(
          idSetChanges(scenarioStore.changes),
          idSetChanges(chats.changes("campaign")),
        ).pipe(
          Stream.mapEffect(() => campaignStore.scenarioIds),
          Stream.changes,
        ),
        excerpt: Effect.fnUntraced(function* (chatId) {
          const text = yield* chatStore.lastText(chatId);
          if (text === null) return null;
          const replaceLinks = createDocumentLinkReplacer(yield* documentStore.list);
          return excerptOf(replaceLinks(text));
        }),
        play: Effect.fnUntraced(function* (scenarioId) {
          const scenario = yield* scenarioStore.get(scenarioId);
          if (!scenario)
            return yield* Effect.die(new Error(`Scenario ${scenarioId} does not exist`));
          const knowledge: KnowledgeSnapshot[] = [];
          for (const piece of Struct.keys(knowledgePieces)) {
            const document = yield* getPiece(scenario[piece]);
            if (document) {
              const { id, name, text } = document;
              knowledge.push({ documentId: id, role: knowledgePieces[piece], name, text });
            }
          }
          const opening = yield* getPiece(scenario.openingId);
          const replaceLinks = createDocumentLinkReplacer(yield* documentStore.list);
          const openingText = replaceLinks(opening?.text ?? "").trim();
          const messages =
            openingText === ""
              ? []
              : [
                  createMessage({
                    role: "assistant",
                    status: "complete",
                    text: openingText,
                    knowledge,
                  }),
                ];
          const chat: Chat = {
            id: randomUUID(),
            kind: "campaign",
            title: getScenarioTitle(scenario),
            choice: null,
            updatedAt: Date.now(),
            lastStatus: messages.at(-1)?.status ?? null,
            unread: false,
          };
          yield* chatStore
            .create(chat, messages, messages.length === 0 ? knowledge : [])
            .pipe(
              Effect.andThen(campaignStore.create(chat.id, scenario.id, scenario.narratorId)),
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
