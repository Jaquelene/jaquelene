import { Context, Effect, Layer, Schema } from "effect";
import { SqlClient, SqlSchema } from "effect/sql";
import { CampaignSetup } from "#bridge/campaigns.ts";
import { Note } from "#bridge/notes.ts";
import { runQuery } from "#main/storage/run-query.ts";

export const CampaignNote = Schema.Struct({
  ...Note.fields,
  role: Schema.Literals(["instructions", "scenario", "linked"]),
});
export type CampaignNote = typeof CampaignNote.Type;

export class CampaignStore extends Context.Service<
  CampaignStore,
  {
    readonly setups: Effect.Effect<ReadonlyArray<CampaignSetup>>;
    readonly notes: (chatId: string) => Effect.Effect<ReadonlyArray<CampaignNote>>;
    readonly create: (
      chatId: string,
      setup: CampaignSetup,
      notes: ReadonlyArray<CampaignNote>,
    ) => Effect.Effect<void>;
  }
>()("@jaquelene/desktop/CampaignStore") {
  static readonly layer = Layer.effect(CampaignStore)(
    Effect.gen(function* () {
      const sql = yield* SqlClient.SqlClient;

      const findSetups = SqlSchema.findAll({
        Request: Schema.Void,
        Result: CampaignSetup,
        execute: () =>
          sql`SELECT scenario_id, instructions_id, first_scene_id FROM campaign_setups`,
      });

      const findNotes = SqlSchema.findAll({
        Request: Schema.String,
        Result: CampaignNote,
        execute: (chatId) => sql`
          SELECT note_id AS id, name, text, role
          FROM campaign_notes
          WHERE chat_id = ${chatId}
          ORDER BY position
        `,
      });

      return CampaignStore.of({
        setups: runQuery(findSetups(undefined)),
        notes: (chatId) => runQuery(findNotes(chatId)),
        create: (chatId, setup, notes) =>
          Effect.gen(function* () {
            yield* Effect.forEach(
              notes,
              ({ id, ...note }, position) =>
                sql`INSERT INTO campaign_notes ${sql.insert({ ...note, chatId, noteId: id, position })}`,
              { discard: true },
            );
            if (setup.scenarioId === null) return;
            yield* sql`
              INSERT INTO campaign_setups ${sql.insert(setup)}
              ON CONFLICT (scenario_id) DO UPDATE SET
                instructions_id = excluded.instructions_id,
                first_scene_id = excluded.first_scene_id
            `;
          }).pipe(sql.withTransaction, runQuery),
      });
    }),
  );
}
