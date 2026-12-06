import { Effect, Schema, Stream } from "effect";
import { SqlClient } from "effect/sql";
import { ChatKind } from "#bridge/chats.ts";
import { getDocumentName } from "#bridge/documents.ts";
import {
  fileLinkPrefix,
  type FilePlace,
  type FileUsage,
  findEmbeddedFileIds,
  findReferencedFileIds,
  type Use,
} from "#bridge/files.ts";
import { getScenarioTitle } from "#bridge/scenarios.ts";
import { CampaignStore } from "#main/campaigns/campaign-store.ts";
import { Chats } from "#main/chats/chats.ts";
import { Files } from "#main/files/files.ts";
import { ScenarioStore } from "#main/scenarios/scenario-store.ts";
import { decodeRows } from "#main/storage/decode-rows.ts";
import { runQuery } from "#main/storage/run-query.ts";

const mayReferenceFile = `%](${fileLinkPrefix}%`;
const campaignKind = "campaign";

const campaignId = Schema.NullOr(Schema.String);
const decodeUses = decodeRows(
  Schema.Struct({ fileId: Schema.String, id: Schema.String, name: Schema.String, campaignId }),
);
const decodeTexts = decodeRows(
  Schema.Struct({ id: Schema.String, name: Schema.String, text: Schema.String, campaignId }),
);
const decodeTies = decodeRows(Schema.Struct({ fileId: Schema.String, campaignId: Schema.String }));

interface Appearance extends Use {
  readonly place: FilePlace;
  readonly fileId: string;
  readonly campaignId: string | null;
}

type Usage = { -readonly [Key in keyof FileUsage]: Array<FileUsage[Key][number]> };

const findFileUsage = Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient;
  const campaignOf = sql`CASE WHEN chats.kind = ${campaignKind} THEN chats.id END`;
  const [scenarios, campaigns, documents, snapshots, attached, generated] = yield* runQuery(
    Effect.all([
      sql`
        SELECT slot.value AS file_id, scenarios.id, scenarios.title AS name,
          campaigns.chat_id AS campaign_id
        FROM scenarios
        JOIN json_each(json_array(
          scenarios.cover_id, scenarios.banner_id, scenarios.icon_id, scenarios.world_id,
          scenarios.protagonist_id, scenarios.narrator_id, scenarios.opening_id
        )) AS slot
        LEFT JOIN campaigns ON campaigns.scenario_id = scenarios.id
        WHERE slot.value IS NOT NULL
      `.pipe(decodeUses),
      sql`
        SELECT campaigns.narrator_id AS file_id, chats.id, chats.title AS name,
          chats.id AS campaign_id
        FROM campaigns JOIN chats ON chats.id = campaigns.chat_id
        WHERE campaigns.narrator_id IS NOT NULL
      `.pipe(decodeUses),
      sql`
        SELECT files.id, files.name, document_contents.text, NULL AS campaign_id
        FROM files JOIN document_contents ON document_contents.file_id = files.id
        WHERE document_contents.text LIKE ${mayReferenceFile}
      `.pipe(decodeTexts),
      sql`
        SELECT message_knowledge.document_id AS id, message_knowledge.name, message_knowledge.text,
          ${campaignOf} AS campaign_id
        FROM message_knowledge JOIN chats ON chats.id = message_knowledge.chat_id
        WHERE message_knowledge.text LIKE ${mayReferenceFile}
      `.pipe(decodeTexts),
      sql`
        SELECT DISTINCT image.value AS file_id, chats.id, chats.title AS name,
          ${campaignOf} AS campaign_id
        FROM messages
        JOIN chats ON chats.id = messages.chat_id
        JOIN json_each(messages.image_ids) AS image
        WHERE messages.image_ids <> '[]'
      `.pipe(decodeUses),
      sql`
        SELECT file_provenance.file_id, chats.id AS campaign_id
        FROM file_provenance JOIN chats ON chats.id = file_provenance.chat_id
        WHERE chats.kind = ${campaignKind}
      `.pipe(decodeTies),
    ]),
  );

  const referencedBy = (
    texts: typeof documents,
    findIds: (text: string) => ReadonlyArray<string>,
  ): Appearance[] =>
    texts.flatMap(({ id, name, text, campaignId }) =>
      findIds(text)
        .filter((fileId) => fileId !== id)
        .map((fileId) => ({
          place: "documents",
          fileId,
          id,
          name: getDocumentName({ name }),
          campaignId,
        })),
    );

  const appearances: Appearance[] = [
    ...scenarios.map((use) => ({
      ...use,
      place: "scenarios" as const,
      name: getScenarioTitle({ title: use.name }),
    })),
    ...campaigns.map((use) => ({ ...use, place: "campaigns" as const })),
    ...referencedBy(documents, findReferencedFileIds),
    ...referencedBy(snapshots, findEmbeddedFileIds),
    ...attached.map((use) => ({ ...use, place: "chats" as const })),
  ];

  const usage: Record<string, Usage> = {};
  const usageFor = (fileId: string) =>
    (usage[fileId] ??= { scenarios: [], campaigns: [], documents: [], chats: [], campaignIds: [] });
  const tie = (fileId: string, campaignId: string | null) => {
    const { campaignIds } = usageFor(fileId);
    if (campaignId !== null && !campaignIds.includes(campaignId)) campaignIds.push(campaignId);
  };
  for (const { place, fileId, id, name, campaignId } of appearances) {
    const uses = usageFor(fileId)[place];
    if (!uses.some((use) => use.id === id)) uses.push({ id, name });
    tie(fileId, campaignId);
  }
  for (const { fileId, campaignId } of generated) tie(fileId, campaignId);
  return usage;
});

export const makeFileUsage = Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient;
  const files = yield* Files;
  const scenarioStore = yield* ScenarioStore;
  const chats = yield* Chats;
  const campaignStore = yield* CampaignStore;
  const find = Effect.provideService(findFileUsage, SqlClient.SqlClient, sql);
  return Stream.zipLatestAll(
    files.changes(),
    scenarioStore.changes,
    campaignStore.allNarratorChanges,
    ...ChatKind.literals.map(chats.changes),
  ).pipe(Stream.mapEffect(() => find));
});
