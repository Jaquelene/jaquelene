import { Context, Effect, Layer, Schema } from "effect";
import { SqlClient, SqlSchema } from "effect/sql";
import { AgentAttachment } from "#bridge/agent.ts";
import { runQuery } from "#main/storage/run-query.ts";

const AttachmentJson = Schema.fromJsonString(AgentAttachment);
const encodeAttachment = Schema.encodeSync(AttachmentJson);

export class AgentStore extends Context.Service<
  AgentStore,
  {
    readonly attachments: (chatId: string) => Effect.Effect<ReadonlyArray<AgentAttachment>>;
    readonly attach: (chatId: string, attachment: AgentAttachment) => Effect.Effect<void>;
    readonly chatIdsWith: (attachment: AgentAttachment) => Effect.Effect<ReadonlySet<string>>;
  }
>()("@jaquelene/desktop/AgentStore") {
  static readonly layer = Layer.effect(AgentStore)(
    Effect.gen(function* () {
      const sql = yield* SqlClient.SqlClient;

      const findAttachments = SqlSchema.findAll({
        Request: Schema.String,
        Result: Schema.Struct({ attachment: AttachmentJson }),
        execute: (chatId) => sql`
          SELECT attachment FROM agent_attachments WHERE chat_id = ${chatId} ORDER BY rowid
        `,
      });

      const findChatIds = SqlSchema.findAll({
        Request: Schema.String,
        Result: Schema.Struct({ chat_id: Schema.String }),
        execute: (attachment) =>
          sql`SELECT chat_id FROM agent_attachments WHERE attachment = ${attachment}`,
      });

      return AgentStore.of({
        attachments: (chatId) =>
          findAttachments(chatId).pipe(
            Effect.map((rows) => rows.map(({ attachment }) => attachment)),
            runQuery,
          ),
        attach: (chatId, attachment) =>
          sql`
            INSERT OR IGNORE INTO agent_attachments (chat_id, attachment)
            SELECT id, ${encodeAttachment(attachment)} FROM chats WHERE id = ${chatId}
          `.pipe(Effect.asVoid, runQuery),
        chatIdsWith: (attachment) =>
          findChatIds(encodeAttachment(attachment)).pipe(
            Effect.map((rows) => new Set(rows.map(({ chat_id }) => chat_id))),
            runQuery,
          ),
      });
    }),
  );
}
