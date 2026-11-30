import { Context, Effect, Layer, Schema, Struct } from "effect";
import { SqlClient, SqlSchema } from "effect/sql";
import { type Chat, ChatMessage } from "#bridge/chats.ts";
import { ModelChoice } from "#bridge/providers.ts";
import { emptyWriteAheadLog } from "#main/storage/database.ts";
import { dieWithoutContent } from "#main/storage/die-without-content.ts";

const ChatRow = Schema.Struct({
  id: Schema.String,
  title: Schema.String,
  ...ModelChoice.fields,
});

const StoredMessage = Schema.Struct({
  ...ChatMessage.fields,
  ...ModelChoice.fields,
  versionIds: Schema.fromJsonString(ChatMessage.fields.versionIds),
});
export type StoredMessage = typeof StoredMessage.Type;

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
    readonly editMessage: (chatId: string, messageId: string, text: string) => Effect.Effect<void>;
    readonly deleteMessages: (
      chatId: string,
      firstId: string,
      lastId: string,
    ) => Effect.Effect<void>;
    readonly addReply: (chatId: string, reply: StoredMessage) => Effect.Effect<StoredMessage>;
    readonly selectVersion: (chatId: string, messageId: string) => Effect.Effect<void>;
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
            messages.id, messages.role, messages.status, messages.thinking, messages.text,
            messages.error, messages.provider, messages.model, messages.effort,
            json_group_array(
              IFNULL(version.id, messages.id) ORDER BY version.created_at, version.rowid
            ) AS version_ids
          FROM thread
          JOIN messages ON messages.id = thread.id
          LEFT JOIN messages AS version ON version.parent_id = messages.parent_id
          GROUP BY thread.id
          ORDER BY thread.depth DESC
        `,
      });

      const insertMessage = (
        chatId: string,
        parentId: string | null,
        message: StoredMessage,
        createdAt: number,
      ) =>
        sql`INSERT INTO messages ${sql.insert({ ...Struct.omit(message, ["versionIds"]), chatId, parentId, createdAt })}`;

      const insertTurn = Effect.fnUntraced(function* (
        chatId: string,
        parentId: string | null,
        { prompt, reply }: Turn,
        createdAt: number,
      ) {
        yield* insertMessage(chatId, parentId, prompt, createdAt);
        yield* insertMessage(chatId, prompt.id, reply, createdAt);
      });

      const continueFrom = (chatId: string, reply: StoredMessage, updatedAt: number) => sql`
        UPDATE chats
        SET provider = ${reply.provider}, model = ${reply.model}, effort = ${reply.effort},
          last_message_id = ${reply.id}, updated_at = ${updatedAt}
        WHERE id = ${chatId}
      `;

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
            yield* continueFrom(chatId, turn.reply, now);
          }).pipe(sql.withTransaction, dieWithoutContent),
        editMessage: (chatId, messageId, text) =>
          Effect.gen(function* () {
            const [message] = yield* sql`
              UPDATE messages SET text = ${text}
              WHERE id = ${messageId} AND chat_id = ${chatId}
              RETURNING id
            `;
            if (!message) yield* Effect.die(new Error(`Message ${messageId} does not exist`));
          }).pipe(dieWithoutContent),
        deleteMessages: (chatId, firstId, lastId) =>
          Effect.gen(function* () {
            const [first] = yield* sql<{ parentId: string }>`
              SELECT messages.parent_id
              FROM chats
              JOIN messages ON messages.chat_id = chats.id
              WHERE chats.id = ${chatId} AND chats.last_message_id = ${lastId}
                AND messages.id = ${firstId} AND messages.parent_id IS NOT NULL
            `;
            if (!first) {
              return yield* Effect.die(
                new Error(`Can't delete messages ${firstId} to ${lastId} from chat ${chatId}`),
              );
            }
            yield* sql`UPDATE chats SET last_message_id = ${first.parentId} WHERE id = ${chatId}`;
            yield* sql`
              WITH RECURSIVE deleted (id) AS (
                SELECT id FROM messages WHERE parent_id = ${first.parentId}
                UNION ALL
                SELECT messages.id FROM deleted JOIN messages ON messages.parent_id = deleted.id
              )
              DELETE FROM messages WHERE id IN (SELECT id FROM deleted)
            `;
          }).pipe(sql.withTransaction, Effect.andThen(emptyWriteAheadLog(sql)), dieWithoutContent),
        addReply: (chatId, reply) =>
          Effect.gen(function* () {
            const now = Date.now();
            const [prompt] = yield* sql<{ id: string }>`
              SELECT IIF(latest.role = 'user', latest.id, latest.parent_id) AS id
              FROM chats
              JOIN messages AS latest ON latest.id = chats.last_message_id
              WHERE chats.id = ${chatId}
            `;
            if (!prompt) return yield* Effect.die(new Error(`Chat ${chatId} has no messages`));
            const versions = yield* sql<{ id: string }>`
              SELECT id FROM messages WHERE parent_id = ${prompt.id} ORDER BY created_at, rowid
            `;
            yield* insertMessage(chatId, prompt.id, reply, now);
            yield* continueFrom(chatId, reply, now);
            return { ...reply, versionIds: [...versions.map(({ id }) => id), reply.id] };
          }).pipe(sql.withTransaction, dieWithoutContent),
        selectVersion: (chatId, messageId) =>
          sql`
            UPDATE chats
            SET last_message_id = ${messageId}
            WHERE id = ${chatId} AND EXISTS (
              SELECT 1
              FROM messages AS version
              JOIN messages AS latest ON latest.parent_id = version.parent_id
              WHERE version.id = ${messageId} AND latest.id = chats.last_message_id
            )
          `.pipe(Effect.asVoid, dieWithoutContent),
        saveReply: ({ id, status, thinking, text, error }) =>
          sql`
            UPDATE messages
            SET status = ${status}, thinking = ${thinking}, text = ${text}, error = ${error}
            WHERE id = ${id}
          `.pipe(Effect.asVoid, dieWithoutContent),
        delete: (chatIds) =>
          sql`DELETE FROM chats WHERE ${sql.in("id", chatIds)}`.pipe(
            Effect.andThen(emptyWriteAheadLog(sql)),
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
