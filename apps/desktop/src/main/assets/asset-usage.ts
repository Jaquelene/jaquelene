import { Effect } from "effect";
import { SqlClient } from "effect/sql";
import { type AssetUsage, findEmbeddedAssetIds, getAssetLink } from "#bridge/assets.ts";
import { getDocumentName } from "#bridge/documents.ts";
import { runQuery } from "#main/storage/run-query.ts";

const mayEmbedAsset = `%](${getAssetLink("")}%`;
const imageStepTag = "GenerateImage";

type Appearance = [place: keyof AssetUsage, assetId: string, name: string];

export const findAssetUsage = Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient;
  const [covers, documents, chats] = yield* runQuery(
    Effect.all([
      sql<{ assetId: string; title: string }>`
        SELECT campaign_covers.asset_id, chats.title
        FROM campaign_covers JOIN chats ON chats.id = campaign_covers.chat_id
      `,
      sql<{ name: string; text: string }>`
        SELECT name, text FROM documents WHERE text LIKE ${mayEmbedAsset}
        UNION ALL
        SELECT name, text FROM campaign_knowledge WHERE text LIKE ${mayEmbedAsset}
      `,
      sql<{ assetId: string; title: string }>`
        SELECT DISTINCT step.value ->> '$.assetId' AS asset_id, chats.title
        FROM messages
        JOIN chats ON chats.id = messages.chat_id
        JOIN json_each(messages.steps) AS step
        WHERE messages.steps LIKE ${`%"${imageStepTag}"%`}
          AND step.value ->> '$._tag' = ${imageStepTag}
          AND step.value ->> '$.assetId' IS NOT NULL
        UNION
        SELECT image.value, chats.title
        FROM messages
        JOIN chats ON chats.id = messages.chat_id
        JOIN json_each(messages.image_ids) AS image
        WHERE messages.image_ids <> '[]'
      `,
    ]),
  );

  const appearances: Appearance[] = [
    ...covers.map(({ assetId, title }): Appearance => ["covers", assetId, title]),
    ...documents.flatMap((document) =>
      findEmbeddedAssetIds(document.text).map((assetId): Appearance => [
        "documents",
        assetId,
        getDocumentName(document),
      ]),
    ),
    ...chats.map(({ assetId, title }): Appearance => ["chats", assetId, title]),
  ];
  const usage: Record<string, { -readonly [Place in keyof AssetUsage]: string[] }> = {};
  for (const [place, assetId, name] of appearances) {
    const names = (usage[assetId] ??= { covers: [], documents: [], chats: [] })[place];
    if (!names.includes(name)) names.push(name);
  }
  return usage;
});
