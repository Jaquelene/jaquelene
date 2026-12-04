import { Context, Effect, Layer, Schema, Struct } from "effect";
import { SqlClient, type SqlError, type Statement } from "effect/sql";
import { Chat, ChatKind, ChatMessage, KnowledgeSnapshot } from "#bridge/chats.ts";
import { ModelChoice } from "#bridge/providers.ts";
import type { MentionSnapshots } from "#main/chats/message-knowledge.ts";
import { decodeRows } from "#main/storage/decode-rows.ts";
import { runQuery } from "#main/storage/run-query.ts";
import { WriteAheadLog } from "#main/storage/write-ahead-log.ts";

const ChatRow = Schema.Struct({
  ...Chat.fields,
  choice: Schema.NullOr(Schema.fromJsonString(ModelChoice)),
});

const ChatHead = Schema.Struct({
  choice: ChatRow.fields.choice,
  lastMessageId: Schema.NullOr(Schema.String),
});
export type ChatHead = typeof ChatHead.Type;

const StepsJson = Schema.fromJsonString(ChatMessage.fields.steps);
const encodeSteps = Schema.encodeSync(StepsJson);
export const ImageIdsJson = Schema.fromJsonString(ChatMessage.fields.imageIds);
export const encodeImageIds = Schema.encodeSync(ImageIdsJson);

const MessageRow = Schema.Struct({
  ...ChatMessage.fields,
  versionIds: Schema.fromJsonString(ChatMessage.fields.versionIds),
  steps: StepsJson,
  imageIds: ImageIdsJson,
  knowledge: Schema.fromJsonString(ChatMessage.fields.knowledge),
  reusedKnowledge: Schema.fromJsonString(ChatMessage.fields.reusedKnowledge),
});

const noChoice = { provider: null, model: null, effort: null };

export function withThreads(sql: SqlClient.SqlClient, chats: Statement.Fragment) {
  return sql`
    WITH RECURSIVE thread (id, depth) AS (
      SELECT last_message_id, 0 FROM chats WHERE ${chats}
      UNION ALL
      SELECT messages.parent_id, thread.depth + 1
      FROM thread
      JOIN messages ON messages.id = thread.id
      WHERE messages.parent_id IS NOT NULL
    )
  `;
}

export function withThread(sql: SqlClient.SqlClient, chatId: string) {
  return withThreads(sql, sql`chats.id = ${chatId}`);
}

const decodeIds = decodeRows(Schema.Struct({ id: Schema.String }));
const decodeParentIds = decodeRows(Schema.Struct({ parentId: Schema.String }));
const decodeChatIds = decodeRows(Schema.Struct({ chatId: Schema.String }));
const decodeLastMessageIds = decodeRows(
  Schema.Struct({ lastMessageId: Schema.NullOr(Schema.String) }),
);

const ChatContentSize = Schema.Struct({ kind: ChatKind, bytes: Schema.Number });
export type ChatContentSize = typeof ChatContentSize.Type;

export const measureChatContent = Effect.flatMap(SqlClient.SqlClient, (sql) =>
  sql`
    SELECT
      chats.kind,
      total(octet_length(messages.text) + octet_length(messages.steps)) AS bytes
    FROM chats
    LEFT JOIN messages ON messages.chat_id = chats.id
    GROUP BY chats.kind
  `.pipe(decodeRows(ChatContentSize)),
);

export class ChatStore extends Context.Service<
  ChatStore,
  {
    readonly list: Effect.Effect<ReadonlyArray<Chat>>;
    readonly findHead: (chatId: string) => Effect.Effect<ChatHead | null>;
    readonly messages: (chatId: string) => Effect.Effect<ReadonlyArray<ChatMessage>>;
    readonly pendingKnowledge: (chatId: string) => Effect.Effect<ReadonlyArray<KnowledgeSnapshot>>;
    readonly create: (
      chat: Chat,
      messages: ReadonlyArray<ChatMessage>,
      pendingKnowledge: ReadonlyArray<KnowledgeSnapshot>,
    ) => Effect.Effect<void>;
    readonly append: (
      chatId: string,
      messages: ReadonlyArray<ChatMessage>,
      choice: ModelChoice,
    ) => Effect.Effect<void>;
    readonly editMessage: (
      chatId: string,
      messageId: string,
      text: string,
      mentions: MentionSnapshots,
    ) => Effect.Effect<void>;
    readonly deleteMessages: (
      chatId: string,
      firstId: string,
      lastId: string,
    ) => Effect.Effect<void>;
    readonly addReply: (
      chatId: string,
      reply: ChatMessage,
      choice: ModelChoice,
    ) => Effect.Effect<ChatMessage>;
    readonly selectVersion: (chatId: string, messageId: string) => Effect.Effect<void>;
    readonly trySaveReply: (reply: ChatMessage) => Effect.Effect<boolean, SqlError.SqlError>;
    readonly delete: (chatIds: ReadonlyArray<string>) => Effect.Effect<void>;
    readonly stopUnfinishedReplies: Effect.Effect<void>;
  }
>()("@jaquelene/desktop/ChatStore") {
  static readonly layer = Layer.effect(ChatStore)(
    Effect.gen(function* () {
      const sql = yield* SqlClient.SqlClient;
      const writeAheadLog = yield* WriteAheadLog;

      const choiceColumn = sql`
        IIF(
          model IS NULL,
          NULL,
          json_object('provider', provider, 'model', model, 'effort', effort)
        ) AS choice
      `;

      const decodeChats = decodeRows(ChatRow);
      const findChats = sql`
        SELECT id, kind, title, ${choiceColumn}, updated_at
        FROM chats
        ORDER BY updated_at DESC
      `.pipe(decodeChats);

      const decodeChatHeads = decodeRows(ChatHead);
      const findChatHead = (chatId: string) =>
        sql`
          SELECT ${choiceColumn}, last_message_id FROM chats WHERE id = ${chatId}
        `.pipe(decodeChatHeads);

      const knowledgeOf = (reused: boolean) => sql`
        (
          SELECT json_group_array(
            json_object(
              'documentId', message_knowledge.document_id,
              'role', message_knowledge.role,
              'name', message_knowledge.name,
              'text', message_knowledge.text
            ) ORDER BY message_knowledge.position
          )
          FROM message_knowledge
          WHERE message_knowledge.message_id = messages.id AND message_knowledge.reused = ${Number(reused)}
        )
      `;

      const decodeMessages = decodeRows(MessageRow);
      const findMessages = (chatId: string) =>
        sql`
          ${withThread(sql, chatId)}
          SELECT
            messages.id, messages.role, messages.status, messages.steps,
            messages.text, messages.image_ids, messages.error,
            ${knowledgeOf(false)} AS knowledge,
            ${knowledgeOf(true)} AS reused_knowledge,
            messages.created_at, messages.ended_at, messages.waited_ms,
            json_group_array(
              IFNULL(version.id, messages.id) ORDER BY version.created_at, version.rowid
            ) AS version_ids
          FROM thread
          JOIN messages ON messages.id = thread.id
          LEFT JOIN messages AS version ON version.parent_id = messages.parent_id
          GROUP BY thread.id
          ORDER BY thread.depth DESC
        `.pipe(decodeMessages);

      const decodeKnowledge = decodeRows(KnowledgeSnapshot);
      const findPendingKnowledge = (chatId: string) =>
        sql`
          SELECT document_id, role, name, text
          FROM message_knowledge
          WHERE chat_id = ${chatId} AND message_id IS NULL
          ORDER BY position
        `.pipe(decodeKnowledge);

      const insertKnowledge = (
        chatId: string,
        messageId: string | null,
        knowledge: ReadonlyArray<KnowledgeSnapshot>,
        reused = false,
      ) =>
        Effect.forEach(
          knowledge,
          ({ documentId, role, name, text }) => sql`
            INSERT INTO message_knowledge (chat_id, message_id, position, document_id, role, name, text, reused)
            SELECT ${chatId}, ${messageId}, COALESCE(MAX(position) + 1, 0), ${documentId}, ${role}, ${name}, ${text}, ${Number(reused)}
            FROM message_knowledge
            WHERE chat_id = ${chatId} AND message_id IS ${messageId}
          `,
          { discard: true },
        );

      const claimPendingKnowledge = (chatId: string, messageId: string) => sql`
        UPDATE message_knowledge SET message_id = ${messageId}
        WHERE chat_id = ${chatId} AND message_id IS NULL
      `;

      const insertMessages = Effect.fnUntraced(function* (
        chatId: string,
        parentId: string | null,
        messages: ReadonlyArray<ChatMessage>,
        choice: ModelChoice | null,
      ) {
        let lastId = parentId;
        for (const message of messages) {
          const row = {
            ...Struct.omit(message, ["versionIds", "knowledge", "reusedKnowledge"]),
            steps: encodeSteps(message.steps),
            imageIds: encodeImageIds(message.imageIds),
            ...(choice ?? noChoice),
            chatId,
            parentId: lastId,
          };
          yield* sql`INSERT INTO messages ${sql.insert(row)}`;
          if (message.role === "user") yield* claimPendingKnowledge(chatId, message.id);
          yield* insertKnowledge(chatId, message.id, message.knowledge);
          yield* insertKnowledge(chatId, message.id, message.reusedKnowledge, true);
          lastId = message.id;
        }
        return lastId;
      });

      const continueChat = Effect.fnUntraced(function* (
        chatId: string,
        parentId: string | null,
        messages: ReadonlyArray<ChatMessage>,
        choice: ModelChoice,
      ) {
        const now = Date.now();
        const lastMessageId = yield* insertMessages(chatId, parentId, messages, choice);
        yield* sql`
          UPDATE chats
          SET provider = ${choice.provider}, model = ${choice.model}, effort = ${choice.effort},
            last_message_id = ${lastMessageId}, updated_at = ${now}
          WHERE id = ${chatId}
        `;
      });

      return ChatStore.of({
        list: runQuery(findChats),
        findHead: (chatId) =>
          findChatHead(chatId).pipe(
            Effect.map(([head]) => head ?? null),
            runQuery,
          ),
        messages: (chatId) => findMessages(chatId).pipe(runQuery),
        pendingKnowledge: (chatId) => findPendingKnowledge(chatId).pipe(runQuery),
        create: ({ id, kind, title, choice, updatedAt }, messages, pendingKnowledge) =>
          Effect.gen(function* () {
            const lastMessageId = messages.at(-1)?.id ?? null;
            const row = {
              id,
              kind,
              title,
              ...(choice ?? noChoice),
              lastMessageId,
              updatedAt,
            };
            yield* sql`INSERT INTO chats ${sql.insert(row)}`;
            yield* insertMessages(id, null, messages, choice);
            yield* insertKnowledge(id, null, pendingKnowledge);
          }).pipe(sql.withTransaction, runQuery),
        append: (chatId, messages, choice) =>
          Effect.gen(function* () {
            const [chat] = yield* sql`
              SELECT last_message_id FROM chats WHERE id = ${chatId}
            `.pipe(decodeLastMessageIds);
            if (!chat) return yield* Effect.die(new Error(`Chat ${chatId} does not exist`));
            yield* continueChat(chatId, chat.lastMessageId, messages, choice);
          }).pipe(sql.withTransaction, runQuery),
        editMessage: (chatId, messageId, text, mentions) =>
          Effect.gen(function* () {
            const [message] = yield* sql`
              UPDATE messages SET text = ${text}
              WHERE id = ${messageId} AND chat_id = ${chatId}
              RETURNING id
            `;
            if (!message)
              return yield* Effect.die(new Error(`Message ${messageId} does not exist`));
            yield* insertKnowledge(chatId, messageId, mentions.knowledge);
            yield* insertKnowledge(chatId, messageId, mentions.reusedKnowledge, true);
          }).pipe(sql.withTransaction, runQuery),
        deleteMessages: (chatId, firstId, lastId) =>
          Effect.gen(function* () {
            const [first] = yield* sql`
              SELECT messages.parent_id
              FROM chats
              JOIN messages ON messages.chat_id = chats.id
              WHERE chats.id = ${chatId} AND chats.last_message_id = ${lastId}
                AND messages.id = ${firstId} AND messages.parent_id IS NOT NULL
            `.pipe(decodeParentIds);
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
          }).pipe(sql.withTransaction, Effect.andThen(writeAheadLog.truncate), runQuery),
        addReply: (chatId, reply, choice) =>
          Effect.gen(function* () {
            const [prompt] = yield* sql`
              SELECT prompt.id
              FROM chats
              JOIN messages AS latest ON latest.id = chats.last_message_id
              JOIN messages AS prompt
                ON prompt.id = IIF(latest.role = 'user', latest.id, latest.parent_id)
              WHERE chats.id = ${chatId}
            `.pipe(decodeIds);
            if (!prompt) return yield* Effect.die(new Error(`Chat ${chatId} has no prompt`));
            const versions = yield* sql`
              SELECT id FROM messages WHERE parent_id = ${prompt.id} ORDER BY created_at, rowid
            `.pipe(decodeIds);
            yield* continueChat(chatId, prompt.id, [reply], choice);
            return { ...reply, versionIds: [...versions.map(({ id }) => id), reply.id] };
          }).pipe(sql.withTransaction, runQuery),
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
          `.pipe(Effect.asVoid, runQuery),
        trySaveReply: ({ id, status, steps, text, error, endedAt, waitedMs }) =>
          Effect.gen(function* () {
            const [saved] = yield* sql`
              UPDATE messages
              SET status = ${status}, steps = ${encodeSteps(steps)},
                text = ${text}, error = ${error}, ended_at = ${endedAt}, waited_ms = ${waitedMs}
              WHERE id = ${id} AND status = 'streaming'
              RETURNING chat_id
            `.pipe(decodeChatIds);
            if (saved && endedAt !== null) {
              yield* sql`UPDATE chats SET updated_at = ${endedAt} WHERE id = ${saved.chatId}`;
            }
            return saved !== undefined;
          }).pipe(sql.withTransaction),
        delete: (chatIds) =>
          sql`DELETE FROM chats WHERE ${sql.in("id", chatIds)}`.pipe(
            Effect.andThen(writeAheadLog.truncate),
            runQuery,
          ),
        stopUnfinishedReplies:
          sql`UPDATE messages SET status = 'stopped' WHERE status = 'streaming'`.pipe(
            Effect.asVoid,
            runQuery,
          ),
      });
    }),
  );
}
