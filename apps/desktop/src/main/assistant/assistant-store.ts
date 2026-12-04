import { Context, Effect, Layer, Schema } from "effect";
import { SqlClient } from "effect/sql";
import { AssistantAttachment } from "#bridge/assistant.ts";
import { runQuery } from "#main/storage/run-query.ts";
import { SqlSchema } from "#main/storage/sql-schema.ts";

const AttachmentJson = Schema.fromJsonString(AssistantAttachment);
const encodeAttachment = Schema.encodeSync(AttachmentJson);

export class AssistantStore extends Context.Service<
  AssistantStore,
  {
    readonly attachments: (chatId: string) => Effect.Effect<ReadonlyArray<AssistantAttachment>>;
    readonly attach: (chatId: string, attachment: AssistantAttachment) => Effect.Effect<void>;
    readonly chatIdsWith: (attachment: AssistantAttachment) => Effect.Effect<ReadonlySet<string>>;
  }
>()("@jaquelene/desktop/AssistantStore") {
  static readonly layer = Layer.effect(AssistantStore)(
    Effect.gen(function* () {
      const sql = yield* SqlClient.SqlClient;

      const findAttachments = SqlSchema.findAll({
        Request: Schema.String,
        Result: Schema.Struct({ attachment: AttachmentJson }),
        execute: (chatId) => sql`
          SELECT attachment FROM assistant_attachments WHERE chat_id = ${chatId} ORDER BY rowid
        `,
      });

      const findChatIds = SqlSchema.findAll({
        Request: Schema.String,
        Result: Schema.Struct({ chatId: Schema.String }),
        execute: (attachment) =>
          sql`SELECT chat_id FROM assistant_attachments WHERE attachment = ${attachment}`,
      });

      return AssistantStore.of({
        attachments: (chatId) =>
          findAttachments(chatId).pipe(
            Effect.map((rows) => rows.map(({ attachment }) => attachment)),
            runQuery,
          ),
        attach: (chatId, attachment) =>
          sql`
            INSERT OR IGNORE INTO assistant_attachments (chat_id, attachment)
            SELECT id, ${encodeAttachment(attachment)} FROM chats WHERE id = ${chatId}
          `.pipe(Effect.asVoid, runQuery),
        chatIdsWith: (attachment) =>
          findChatIds(encodeAttachment(attachment)).pipe(
            Effect.map((rows) => new Set(rows.map(({ chatId }) => chatId))),
            runQuery,
          ),
      });
    }),
  );
}
