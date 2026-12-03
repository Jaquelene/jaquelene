import { Context, Effect, Layer, Schema } from "effect";
import { SqlClient, SqlSchema } from "effect/sql";
import { CampaignSetup } from "#bridge/campaigns.ts";
import { Document } from "#bridge/documents.ts";
import { runQuery } from "#main/storage/run-query.ts";

export const CampaignDocument = Schema.Struct({
  ...Document.fields,
  role: Schema.Literals(["instructions", "world", "pc", "linked"]),
});
export type CampaignDocument = typeof CampaignDocument.Type;

export class CampaignStore extends Context.Service<
  CampaignStore,
  {
    readonly setups: Effect.Effect<ReadonlyArray<CampaignSetup>>;
    readonly documents: (chatId: string) => Effect.Effect<ReadonlyArray<CampaignDocument>>;
    readonly create: (
      chatId: string,
      setup: CampaignSetup,
      documents: ReadonlyArray<CampaignDocument>,
    ) => Effect.Effect<void>;
  }
>()("@jaquelene/desktop/CampaignStore") {
  static readonly layer = Layer.effect(CampaignStore)(
    Effect.gen(function* () {
      const sql = yield* SqlClient.SqlClient;

      const findSetups = SqlSchema.findAll({
        Request: Schema.Void,
        Result: CampaignSetup,
        execute: () => sql`
          SELECT world_id, pc_id, instructions_id, opening_id
          FROM campaign_setups
          ORDER BY id DESC
        `,
      });

      const findDocuments = SqlSchema.findAll({
        Request: Schema.String,
        Result: CampaignDocument,
        execute: (chatId) => sql`
          SELECT document_id AS id, name, text, role
          FROM campaign_documents
          WHERE chat_id = ${chatId}
          ORDER BY position
        `,
      });

      return CampaignStore.of({
        setups: runQuery(findSetups(undefined)),
        documents: (chatId) => runQuery(findDocuments(chatId)),
        create: (chatId, setup, documents) =>
          Effect.gen(function* () {
            yield* Effect.forEach(
              documents,
              ({ id, ...document }, position) =>
                sql`INSERT INTO campaign_documents ${sql.insert({ ...document, chatId, documentId: id, position })}`,
              { discard: true },
            );
            yield* sql`INSERT INTO campaign_setups ${sql.insert(setup)}`;
          }).pipe(sql.withTransaction, runQuery),
      });
    }),
  );
}
