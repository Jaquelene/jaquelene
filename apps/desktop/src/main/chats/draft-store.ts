import { Context, Effect, Layer, Schema } from "effect";
import { SqlClient, SqlSchema } from "effect/sql";
import { dieWithoutContent } from "#main/storage/die-without-content.ts";

export class DraftStore extends Context.Service<
  DraftStore,
  {
    readonly get: (chatId: string | null) => Effect.Effect<string>;
    readonly save: (chatId: string | null, text: string) => Effect.Effect<void>;
  }
>()("@jaquelene/desktop/DraftStore") {
  static readonly layer = Layer.effect(DraftStore)(
    Effect.gen(function* () {
      const sql = yield* SqlClient.SqlClient;

      const findDrafts = SqlSchema.findAll({
        Request: Schema.NullOr(Schema.String),
        Result: Schema.Struct({ text: Schema.String }),
        execute: (chatId) => sql`SELECT text FROM drafts WHERE chat_id IS ${chatId}`,
      });

      return DraftStore.of({
        get: (chatId) =>
          findDrafts(chatId).pipe(
            Effect.map(([draft]) => draft?.text ?? ""),
            dieWithoutContent,
          ),
        save: (chatId, text) =>
          Effect.gen(function* () {
            yield* sql`DELETE FROM drafts WHERE chat_id IS ${chatId}`;
            if (text === "") return;
            yield* sql`
              INSERT INTO drafts (chat_id, text)
              SELECT ${chatId}, ${text}
              WHERE ${chatId} IS NULL OR EXISTS (SELECT 1 FROM chats WHERE id = ${chatId})
            `;
          }).pipe(sql.withTransaction, dieWithoutContent),
      });
    }),
  );
}
