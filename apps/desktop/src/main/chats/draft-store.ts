import { Context, Effect, Layer, Schema } from "effect";
import { SqlClient, SqlSchema } from "effect/sql";
import { ChatDraft } from "#bridge/chats.ts";
import { runQuery } from "#main/storage/run-query.ts";

const ImageIdsJson = Schema.fromJsonString(ChatDraft.fields.imageIds);
const encodeImageIds = Schema.encodeSync(ImageIdsJson);
const DraftRow = Schema.Struct({ ...ChatDraft.fields, imageIds: ImageIdsJson });

const emptyDraft: ChatDraft = { text: "", imageIds: [] };

export class DraftStore extends Context.Service<
  DraftStore,
  {
    readonly get: (chatId: string) => Effect.Effect<ChatDraft>;
    readonly saveText: (chatId: string, text: string) => Effect.Effect<void>;
    readonly saveImages: (chatId: string, imageIds: ReadonlyArray<string>) => Effect.Effect<void>;
  }
>()("@jaquelene/desktop/DraftStore") {
  static readonly layer = Layer.effect(DraftStore)(
    Effect.gen(function* () {
      const sql = yield* SqlClient.SqlClient;

      const findDrafts = SqlSchema.findAll({
        Request: Schema.String,
        Result: DraftRow,
        execute: (chatId) => sql`SELECT text, image_ids FROM drafts WHERE chat_id = ${chatId}`,
      });

      const dropIfEmpty = (chatId: string) =>
        sql`DELETE FROM drafts WHERE chat_id = ${chatId} AND text = '' AND image_ids = '[]'`;

      return DraftStore.of({
        get: (chatId) =>
          findDrafts(chatId).pipe(
            Effect.map(([draft]) => draft ?? emptyDraft),
            runQuery,
          ),
        saveText: (chatId, text) =>
          sql`
            INSERT INTO drafts (chat_id, text, image_ids)
            SELECT id, ${text}, '[]' FROM chats WHERE id = ${chatId}
            ON CONFLICT (chat_id) DO UPDATE SET text = excluded.text
          `.pipe(Effect.andThen(dropIfEmpty(chatId)), sql.withTransaction, runQuery),
        saveImages: (chatId, imageIds) =>
          sql`
            INSERT INTO drafts (chat_id, text, image_ids)
            SELECT id, '', ${encodeImageIds(imageIds)} FROM chats WHERE id = ${chatId}
            ON CONFLICT (chat_id) DO UPDATE SET image_ids = excluded.image_ids
          `.pipe(Effect.andThen(dropIfEmpty(chatId)), sql.withTransaction, runQuery),
      });
    }),
  );
}
