import { Effect } from "effect";
import { SqlClient } from "effect/sql";
import { type AssetUsage, findEmbeddedAssetIds, getAssetLink } from "#bridge/assets.ts";
import { getDocumentName } from "#bridge/documents.ts";
import { runQuery } from "#main/storage/run-query.ts";

const mayEmbedAsset = `%](${getAssetLink("")}%`;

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
        SELECT name, text FROM campaign_documents WHERE text LIKE ${mayEmbedAsset}
      `,
      sql<{ assetId: string; title: string }>`
        SELECT DISTINCT step.value ->> '$.assetId' AS asset_id, chats.title
        FROM messages
        JOIN chats ON chats.id = messages.chat_id
        JOIN json_each(messages.steps) AS step
        WHERE messages.steps LIKE '%"GenerateImage"%'
          AND step.value ->> '$._tag' = 'GenerateImage'
          AND step.value ->> '$.assetId' IS NOT NULL
      `,
    ]),
  );

  const usage: Record<string, Record<keyof AssetUsage, Set<string>>> = {};
  const usageOf = (assetId: string) =>
    (usage[assetId] ??= { covers: new Set(), documents: new Set(), chats: new Set() });
  for (const { assetId, title } of covers) usageOf(assetId).covers.add(title);
  for (const { assetId, title } of chats) usageOf(assetId).chats.add(title);
  for (const document of documents) {
    for (const assetId of findEmbeddedAssetIds(document.text)) {
      usageOf(assetId).documents.add(getDocumentName(document));
    }
  }
  return Object.fromEntries(
    Object.entries(usage).map(([assetId, sets]): [string, AssetUsage] => [
      assetId,
      { covers: [...sets.covers], documents: [...sets.documents], chats: [...sets.chats] },
    ]),
  );
});
