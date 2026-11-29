import { Context, Effect, Layer, Schema } from "effect";
import { SqlClient, SqlSchema } from "effect/sql";
import { type Chat, ChatMessage } from "#bridge/chats.ts";
import { ModelChoice } from "#bridge/providers.ts";

const ChatRow = Schema.Struct({
  id: Schema.String,
  title: Schema.String,
  ...ModelChoice.fields,
});

const StoredMessage = Schema.Struct({
  ...ChatMessage.fields,
  ...ModelChoice.fields,
  upstreamProvider: Schema.NullOr(Schema.String),
  generationId: Schema.NullOr(Schema.String),
  cost: Schema.NullOr(Schema.Number),
});
export type StoredMessage = typeof StoredMessage.Type;

const dieWithoutContent = <A>(effect: Effect.Effect<A, { readonly _tag: string }>) =>
  Effect.catch(effect, ({ _tag }) => Effect.die(new Error(`Chat storage failed: ${_tag}`)));

export interface Turn {
  readonly prompt: StoredMessage;
  readonly reply: StoredMessage;
}

export class ChatStore extends Context.Service<
  ChatStore,
  {
    readonly list: Effect.Effect<ReadonlyArray<Chat>>;
    readonly messages: (chatId: string) => Effect.Effect<ReadonlyArray<StoredMessage>>;
    readonly create: (chat: Chat, turn: Turn) => Effect.Effect<void>;
    readonly append: (chatId: string, turn: Turn) => Effect.Effect<void>;
    readonly saveReply: (reply: StoredMessage) => Effect.Effect<void>;
    readonly stopUnfinishedReplies: Effect.Effect<void>;
  }
>()("@jaquelene/desktop/ChatStore") {
  static readonly layer = Layer.effect(ChatStore)(
    Effect.gen(function* () {
      const sql = yield* SqlClient.SqlClient;

      const findChats = SqlSchema.findAll({
        Request: Schema.Void,
        Result: ChatRow,
        execute: () => sql`
          SELECT id, title, provider, model, effort FROM chats ORDER BY updated_at DESC
        `,
      });

      const findMessages = SqlSchema.findAll({
        Request: Schema.String,
        Result: StoredMessage,
        execute: (chatId) => sql`
          WITH RECURSIVE thread (id, depth) AS (
            SELECT last_message_id, 0 FROM chats WHERE id = ${chatId}
            UNION ALL
            SELECT messages.parent_id, thread.depth + 1
            FROM thread
            JOIN messages ON messages.id = thread.id
            WHERE messages.parent_id IS NOT NULL
          )
          SELECT
            messages.id, role, status, thinking, text, error, provider, model, effort,
            upstream_provider AS "upstreamProvider", generation_id AS "generationId", cost
          FROM thread
          JOIN messages ON messages.id = thread.id
          ORDER BY thread.depth DESC
        `,
      });

      const insertMessage = (
        chatId: string,
        parentId: string | null,
        { id, role, status, text, provider, model, effort }: StoredMessage,
        createdAt: number,
      ) => sql`
        INSERT INTO messages (
          id, chat_id, parent_id, role, status, text, provider, model, effort, created_at
        )
        VALUES (
          ${id}, ${chatId}, ${parentId}, ${role}, ${status}, ${text}, ${provider}, ${model},
          ${effort}, ${createdAt}
        )
      `;

      const insertTurn = Effect.fnUntraced(function* (
        chatId: string,
        parentId: string | null,
        { prompt, reply }: Turn,
        createdAt: number,
      ) {
        yield* insertMessage(chatId, parentId, prompt, createdAt);
        yield* insertMessage(chatId, prompt.id, reply, createdAt);
      });

      return ChatStore.of({
        list: findChats(undefined).pipe(
          Effect.map((rows) => rows.map(({ id, title, ...choice }) => ({ id, title, choice }))),
          dieWithoutContent,
        ),
        messages: (chatId) => findMessages(chatId).pipe(dieWithoutContent),
        create: ({ id, title, choice }, turn) =>
          Effect.gen(function* () {
            const now = Date.now();
            yield* sql`
              INSERT INTO chats (id, title, provider, model, effort, last_message_id, updated_at)
              VALUES (
                ${id}, ${title}, ${choice.provider}, ${choice.model}, ${choice.effort},
                ${turn.reply.id}, ${now}
              )
            `;
            yield* insertTurn(id, null, turn, now);
          }).pipe(sql.withTransaction, dieWithoutContent),
        append: (chatId, turn) =>
          Effect.gen(function* () {
            const now = Date.now();
            const [chat] = yield* sql<{ parentId: string }>`
              SELECT last_message_id AS "parentId" FROM chats WHERE id = ${chatId}
            `;
            if (!chat) return yield* Effect.die(new Error(`Chat ${chatId} does not exist`));
            yield* insertTurn(chatId, chat.parentId, turn, now);
            yield* sql`
              UPDATE chats
              SET provider = ${turn.reply.provider}, model = ${turn.reply.model},
                effort = ${turn.reply.effort}, last_message_id = ${turn.reply.id}, updated_at = ${now}
              WHERE id = ${chatId}
            `;
          }).pipe(sql.withTransaction, dieWithoutContent),
        saveReply: ({ id, status, thinking, text, error, upstreamProvider, generationId, cost }) =>
          sql`
            UPDATE messages
            SET status = ${status}, thinking = ${thinking}, text = ${text}, error = ${error},
              upstream_provider = ${upstreamProvider}, generation_id = ${generationId}, cost = ${cost}
            WHERE id = ${id}
          `.pipe(Effect.asVoid, dieWithoutContent),
        stopUnfinishedReplies:
          sql`UPDATE messages SET status = 'stopped' WHERE status = 'streaming'`.pipe(
            Effect.asVoid,
            dieWithoutContent,
          ),
      });
    }),
  );
}
