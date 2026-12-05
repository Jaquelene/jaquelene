import { Effect, Schema } from "effect";
import { SqlClient } from "effect/sql";
import {
  type AssetPlace,
  type AssetUsage,
  findEmbeddedAssetIds,
  getAssetLink,
} from "#bridge/assets.ts";
import { getDocumentName } from "#bridge/documents.ts";
import { getScenarioTitle } from "#bridge/scenarios.ts";
import { decodeRows } from "#main/storage/decode-rows.ts";
import { runQuery } from "#main/storage/run-query.ts";

const mayEmbedAsset = `%](${getAssetLink("")}%`;
const imageStepTag = "GenerateImage";
const campaignKind = "campaign";

const campaignId = Schema.NullOr(Schema.String);
const AssetTitle = Schema.Struct({ assetId: Schema.String, title: Schema.String, campaignId });
type AssetTitle = typeof AssetTitle.Type;
const decodeAssetTitles = decodeRows(AssetTitle);
const decodeNamedTexts = decodeRows(
  Schema.Struct({ name: Schema.String, text: Schema.String, campaignId }),
);

interface Appearance {
  place: AssetPlace | null;
  assetId: string;
  name: string;
  campaignId: string | null;
}

function appearAs(place: AssetPlace | null) {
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
        SELECT name, text, NULL AS campaign_id FROM documents WHERE text LIKE ${mayEmbedAsset}
        UNION ALL
        SELECT message_knowledge.name, message_knowledge.text, ${campaignOf} AS campaign_id
        FROM message_knowledge JOIN chats ON chats.id = message_knowledge.chat_id
        WHERE message_knowledge.text LIKE ${mayEmbedAsset}
      `.pipe(decodeNamedTexts),
      sql`
        SELECT DISTINCT step.value ->> '$.assetId' AS asset_id, chats.title, ${campaignOf} AS campaign_id
        FROM messages
        JOIN chats ON chats.id = messages.chat_id
        JOIN json_each(messages.steps) AS step
        WHERE messages.steps LIKE ${`%"${imageStepTag}"%`}
          AND step.value ->> '$._tag' = ${imageStepTag}
          AND step.value ->> '$.assetId' IS NOT NULL
          AND chats.kind = ${campaignKind}
      `.pipe(decodeAssetTitles),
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
      findEmbeddedAssetIds(document.text).map((assetId) => ({
        place: "documents" as const,
        assetId,
        name: getDocumentName(document),
        campaignId: document.campaignId,
      })),
    ),
    ...generatedInCampaigns.map(appearAs(null)),
    ...attached.map(appearAs("chats")),
  ];
  const usage: Record<string, { -readonly [Key in keyof AssetUsage]: string[] }> = {};
  for (const { place, assetId, name, campaignId } of appearances) {
    const found = (usage[assetId] ??= { artwork: [], documents: [], chats: [], campaignIds: [] });
    if (place !== null && !found[place].includes(name)) found[place].push(name);
    if (campaignId !== null && !found.campaignIds.includes(campaignId)) {
      found.campaignIds.push(campaignId);
    }
  }
  return usage;
});
