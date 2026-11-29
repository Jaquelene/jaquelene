import { Context, Effect, Layer, Schema } from "effect";
import { SqlClient, SqlSchema } from "effect/sql";
import { type Chat, ChatMessage } from "#bridge/chats.ts";
import { ModelChoice } from "#bridge/providers.ts";
import { emptyWriteAheadLog } from "#main/storage/database.ts";

const ChatRow = Schema.Struct({
  id: Schema.String,
  title: Schema.String,
  ...ModelChoice.fields,
});

const StoredMessage = Schema.Struct({
  ...ChatMessage.fields,
  ...ModelChoice.fields,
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
    readonly delete: (chatIds: ReadonlyArray<string>) => Effect.Effect<void>;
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
            messages.id, role, status, thinking, text, error, provider, model, effort
          FROM thread
          JOIN messages ON messages.id = thread.id
          ORDER BY thread.depth DESC
        `,
      });

      const insertMessage = (
        chatId: string,
        parentId: string | null,
        message: StoredMessage,
        createdAt: number,
      ) => sql`INSERT INTO messages ${sql.insert({ ...message, chatId, parentId, createdAt })}`;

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
            const chat = { id, title, ...choice, lastMessageId: turn.reply.id, updatedAt: now };
            yield* sql`INSERT INTO chats ${sql.insert(chat)}`;
            yield* insertTurn(id, null, turn, now);
          }).pipe(sql.withTransaction, dieWithoutContent),
        append: (chatId, turn) =>
          Effect.gen(function* () {
            const now = Date.now();
            const [chat] = yield* sql<{ lastMessageId: string }>`
              SELECT last_message_id FROM chats WHERE id = ${chatId}
            `;
            if (!chat) return yield* Effect.die(new Error(`Chat ${chatId} does not exist`));
            yield* insertTurn(chatId, chat.lastMessageId, turn, now);
            yield* sql`
              UPDATE chats
              SET provider = ${turn.reply.provider}, model = ${turn.reply.model},
                effort = ${turn.reply.effort}, last_message_id = ${turn.reply.id}, updated_at = ${now}
              WHERE id = ${chatId}
            `;
          }).pipe(sql.withTransaction, dieWithoutContent),
        saveReply: ({ id, status, thinking, text, error }) =>
          sql`
            UPDATE messages
            SET status = ${status}, thinking = ${thinking}, text = ${text}, error = ${error}
            WHERE id = ${id}
          `.pipe(Effect.asVoid, dieWithoutContent),
        delete: (chatIds) =>
          sql`DELETE FROM chats WHERE ${sql.in("id", chatIds)}`.pipe(
            Effect.andThen(emptyWriteAheadLog),
            Effect.provideService(SqlClient.SqlClient, sql),
            dieWithoutContent,
          ),
        stopUnfinishedReplies:
          sql`UPDATE messages SET status = 'stopped' WHERE status = 'streaming'`.pipe(
            Effect.asVoid,
            dieWithoutContent,
          ),
      });
    }),
  );
}
