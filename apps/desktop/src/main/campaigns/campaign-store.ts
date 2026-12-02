import { Context, Effect, Layer, Schema } from "effect";
import { SqlClient, SqlSchema } from "effect/sql";
import { CampaignSetup } from "#bridge/campaigns.ts";
import { Entry } from "#bridge/entries.ts";
import { runQuery } from "#main/storage/run-query.ts";

export const CampaignEntry = Schema.Struct({
  ...Entry.fields,
  role: Schema.Literals(["instructions", "world", "linked"]),
});
export type CampaignEntry = typeof CampaignEntry.Type;

export class CampaignStore extends Context.Service<
  CampaignStore,
  {
    readonly setups: Effect.Effect<ReadonlyArray<CampaignSetup>>;
    readonly entries: (chatId: string) => Effect.Effect<ReadonlyArray<CampaignEntry>>;
    readonly create: (
      chatId: string,
      setup: CampaignSetup,
      entries: ReadonlyArray<CampaignEntry>,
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
          SELECT world_id, instructions_id, opening_id
          FROM campaign_setups
          ORDER BY id DESC
        `,
      });

      const findEntries = SqlSchema.findAll({
        Request: Schema.String,
        Result: CampaignEntry,
        execute: (chatId) => sql`
          SELECT entry_id AS id, name, text, role
          FROM campaign_entries
          WHERE chat_id = ${chatId}
          ORDER BY position
        `,
      });

      return CampaignStore.of({
        setups: runQuery(findSetups(undefined)),
        entries: (chatId) => runQuery(findEntries(chatId)),
        create: (chatId, setup, entries) =>
          Effect.gen(function* () {
            yield* Effect.forEach(
              entries,
              ({ id, ...entry }, position) =>
                sql`INSERT INTO campaign_entries ${sql.insert({ ...entry, chatId, entryId: id, position })}`,
              { discard: true },
            );
            yield* sql`INSERT INTO campaign_setups ${sql.insert(setup)}`;
          }).pipe(sql.withTransaction, runQuery),
      });
    }),
  );
}
