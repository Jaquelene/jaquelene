import { Effect, Schema } from "effect";
import { SqlClient } from "effect/sql";
import type { AssetPlace, AssetUsage } from "#bridge/assets.ts";
import { getDocumentName } from "#bridge/documents.ts";
import { fileLinkPrefix, findEmbeddedFileIds } from "#bridge/files.ts";
import { getScenarioTitle } from "#bridge/scenarios.ts";
import { decodeRows } from "#main/storage/decode-rows.ts";
import { runQuery } from "#main/storage/run-query.ts";

const mayEmbedFile = `%](${fileLinkPrefix}%`;
const imageStepTag = "GenerateImage";
const campaignKind = "campaign";

const campaignId = Schema.NullOr(Schema.String);
const AssetTitle = Schema.Struct({ assetId: Schema.String, title: Schema.String, campaignId });
type AssetTitle = typeof AssetTitle.Type;
const decodeAssetTitles = decodeRows(AssetTitle);
const decodeCampaignTies = decodeRows(
  Schema.Struct({ assetId: Schema.String, campaignId: Schema.String }),
);
const decodeNamedTexts = decodeRows(
  Schema.Struct({ name: Schema.String, text: Schema.String, campaignId }),
);

interface Appearance {
  place: AssetPlace;
  assetId: string;
  name: string;
  campaignId: string | null;
}

function appearAs(place: AssetPlace) {
  return ({ assetId, title, campaignId }: AssetTitle): Appearance => ({
    place,
    assetId,
    name: title,
    campaignId,
  });
}

export const findAssetUsage = Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient;
  const campaignOf = sql`CASE WHEN chats.kind = ${campaignKind} THEN chats.id END`;
  const [artwork, documents, generatedInCampaigns, attached] = yield* runQuery(
    Effect.all([
      sql`
        SELECT slot.value AS asset_id, scenarios.title, campaigns.chat_id AS campaign_id
        FROM scenarios
        JOIN json_each(json_array(scenarios.cover_id, scenarios.banner_id, scenarios.icon_id)) AS slot
        LEFT JOIN campaigns ON campaigns.scenario_id = scenarios.id
        WHERE slot.value IS NOT NULL
      `.pipe(decodeAssetTitles),
      sql`
        SELECT files.name, document_contents.text, NULL AS campaign_id
        FROM files JOIN document_contents ON document_contents.file_id = files.id
        WHERE document_contents.text LIKE ${mayEmbedFile}
        UNION ALL
        SELECT message_knowledge.name, message_knowledge.text, ${campaignOf} AS campaign_id
        FROM message_knowledge JOIN chats ON chats.id = message_knowledge.chat_id
        WHERE message_knowledge.text LIKE ${mayEmbedFile}
      `.pipe(decodeNamedTexts),
      sql`
        SELECT DISTINCT step.value ->> '$.assetId' AS asset_id, chats.id AS campaign_id
        FROM messages
        JOIN chats ON chats.id = messages.chat_id
        JOIN json_each(messages.steps) AS step
        WHERE chats.kind = ${campaignKind}
          AND messages.steps LIKE ${`%"${imageStepTag}"%`}
          AND step.value ->> '$._tag' = ${imageStepTag}
          AND step.value ->> '$.assetId' IS NOT NULL
      `.pipe(decodeCampaignTies),
      sql`
        SELECT DISTINCT image.value AS asset_id, chats.title, ${campaignOf} AS campaign_id
        FROM messages
        JOIN chats ON chats.id = messages.chat_id
        JOIN json_each(messages.image_ids) AS image
        WHERE messages.image_ids <> '[]'
      `.pipe(decodeAssetTitles),
    ]),
  );

  const appearances: Appearance[] = [
    ...artwork.map((art) => appearAs("artwork")({ ...art, title: getScenarioTitle(art) })),
    ...documents.flatMap((document) =>
      findEmbeddedFileIds(document.text).map((assetId) => ({
        place: "documents" as const,
        assetId,
        name: getDocumentName(document),
        campaignId: document.campaignId,
      })),
    ),
    ...attached.map(appearAs("chats")),
  ];
  const usage: Record<string, { -readonly [Key in keyof AssetUsage]: string[] }> = {};
  const usageFor = (assetId: string) =>
    (usage[assetId] ??= { artwork: [], documents: [], chats: [], campaignIds: [] });
  const tie = (assetId: string, campaignId: string | null) => {
    const { campaignIds } = usageFor(assetId);
    if (campaignId !== null && !campaignIds.includes(campaignId)) campaignIds.push(campaignId);
  };
  for (const { place, assetId, name, campaignId } of appearances) {
    const found = usageFor(assetId);
    if (!found[place].includes(name)) found[place].push(name);
    tie(assetId, campaignId);
  }
  for (const { assetId, campaignId } of generatedInCampaigns) tie(assetId, campaignId);
  return usage;
});
