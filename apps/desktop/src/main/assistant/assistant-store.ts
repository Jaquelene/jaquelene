import { Context, Effect, Layer, Schema } from "effect";
import { SqlClient } from "effect/sql";
import { AssistantAttachment } from "#bridge/assistant.ts";
import { decodeRows } from "#main/storage/decode-rows.ts";
import { runQuery } from "#main/storage/run-query.ts";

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

      const decodeAttachments = decodeRows(Schema.Struct({ attachment: AttachmentJson }));
      const findAttachments = (chatId: string) =>
        sql`
          SELECT attachment FROM assistant_attachments WHERE chat_id = ${chatId} ORDER BY rowid
        `.pipe(decodeAttachments);

      const decodeChatIds = decodeRows(Schema.Struct({ chatId: Schema.String }));
      const findChatIds = (attachment: string) =>
        sql`SELECT chat_id FROM assistant_attachments WHERE attachment = ${attachment}`.pipe(
          decodeChatIds,
        );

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
