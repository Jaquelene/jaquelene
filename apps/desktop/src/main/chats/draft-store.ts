import { Context, Effect, Layer, Schema } from "effect";
import { SqlClient } from "effect/sql";
import { runQuery } from "#main/storage/run-query.ts";
import { SqlSchema } from "#main/storage/sql-schema.ts";

export class DraftStore extends Context.Service<
  DraftStore,
  {
    readonly get: (chatId: string) => Effect.Effect<string>;
    readonly save: (chatId: string, text: string) => Effect.Effect<void>;
  }
>()("@jaquelene/desktop/DraftStore") {
  static readonly layer = Layer.effect(DraftStore)(
    Effect.gen(function* () {
      const sql = yield* SqlClient.SqlClient;

      const findDrafts = SqlSchema.findAll({
        Request: Schema.String,
        Result: Schema.Struct({ text: Schema.String }),
        execute: (chatId) => sql`SELECT text FROM drafts WHERE chat_id = ${chatId}`,
      });

      return DraftStore.of({
        get: (chatId) =>
          findDrafts(chatId).pipe(
            Effect.map(([draft]) => draft?.text ?? ""),
            runQuery,
          ),
        save: (chatId, text) =>
          Effect.gen(function* () {
            yield* sql`DELETE FROM drafts WHERE chat_id = ${chatId}`;
            if (text === "") return;
            yield* sql`
              INSERT INTO drafts (chat_id, text)
              SELECT id, ${text} FROM chats WHERE id = ${chatId}
            `;
          }).pipe(sql.withTransaction, runQuery),
      });
    }),
  );
}
