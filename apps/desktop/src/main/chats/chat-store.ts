import { Context, Effect, Layer, Schema, Stream, Struct, SubscriptionRef } from "effect";
import { SqlClient, type SqlError, type Statement } from "effect/sql";
import {
  Chat,
  ChatKind,
  type ChatKnowledge,
  ChatMessage,
  KnowledgeSnapshot,
  type MessagePage,
} from "#bridge/chats.ts";
import { ModelChoice } from "#bridge/providers.ts";
import type { MentionSnapshots } from "#main/chats/message-knowledge.ts";
import { type SearchEntry, SearchIndex } from "#main/search/search-index.ts";
import { decodeRows } from "#main/storage/decode-rows.ts";
import { runQuery } from "#main/storage/run-query.ts";
import { WriteAheadLog } from "#main/storage/write-ahead-log.ts";

const ChatRow = Schema.Struct({
  ...Chat.fields,
  choice: Schema.NullOr(Schema.fromJsonString(ModelChoice)),
  unread: Schema.BooleanFromBit,
});

export function endsUnread({ status }: ChatMessage) {
  return status !== "stopped";
}

export function chatSearchEntry({
  kind,
  id,
  title,
}: Pick<Chat, "kind" | "id" | "title">): SearchEntry {
  return { kind, id, title, body: "" };
}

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
const messagePageSize = 40;

function walkThread(
  sql: SqlClient.SqlClient,
  start: Statement.Fragment,
  continues: Statement.Fragment = sql`TRUE`,
) {
  return sql`
    WITH RECURSIVE thread (id, depth) AS (
      ${start}
      UNION ALL
      SELECT messages.parent_id, thread.depth + 1
      FROM thread
      JOIN messages ON messages.id = thread.id
      WHERE messages.parent_id IS NOT NULL AND ${continues}
    )
  `;
}

export function withThreads(sql: SqlClient.SqlClient, chats: Statement.Fragment) {
  return walkThread(sql, sql`SELECT last_message_id, 0 FROM chats WHERE ${chats}`);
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
    readonly lastText: (chatId: string) => Effect.Effect<string | null>;
    readonly findHead: (chatId: string) => Effect.Effect<ChatHead | null>;
    readonly messages: (chatId: string) => Effect.Effect<ReadonlyArray<ChatMessage>>;
    readonly page: (chatId: string, beforeId: string | null) => Effect.Effect<MessagePage>;
    readonly messagesAfter: (
      chatId: string,
      afterId: string | null,
    ) => Effect.Effect<ReadonlyArray<ChatMessage>>;
    readonly message: (chatId: string, messageId: string) => Effect.Effect<ChatMessage | null>;
    readonly searchMessages: (
      match: string,
      messageIds: ReadonlyArray<string>,
      limit: number,
    ) => Effect.Effect<ReadonlyArray<string>>;
    readonly pendingKnowledge: (chatId: string) => Effect.Effect<ReadonlyArray<KnowledgeSnapshot>>;
    readonly knowledge: (chatId: string) => Stream.Stream<ChatKnowledge>;
    readonly threadChanges: (chatId: string) => Stream.Stream<number>;
    readonly create: (
      chat: Chat,
      messages: ReadonlyArray<ChatMessage>,
      pendingKnowledge: ReadonlyArray<KnowledgeSnapshot>,
    ) => Effect.Effect<void>;
    readonly append: (
      chatId: string,
      messages: ReadonlyArray<ChatMessage>,
      choice: ModelChoice,
    ) => Effect.Effect<string | null>;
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
    ) => Effect.Effect<string>;
    readonly addReply: (
      chatId: string,
      reply: ChatMessage,
      choice: ModelChoice,
    ) => Effect.Effect<{ afterId: string; reply: ChatMessage }>;
    readonly selectVersion: (chatId: string, messageId: string) => Effect.Effect<string>;
    readonly trySaveReply: (reply: ChatMessage) => Effect.Effect<boolean, SqlError.SqlError>;
    readonly markRead: (chatId: string) => Effect.Effect<void>;
    readonly delete: (chatIds: ReadonlyArray<string>) => Effect.Effect<void>;
    readonly interruptUnfinishedReplies: Effect.Effect<void>;
  }
>()("@jaquelene/desktop/ChatStore") {
  static readonly layer = Layer.effect(ChatStore)(
    Effect.gen(function* () {
      const sql = yield* SqlClient.SqlClient;
      const writeAheadLog = yield* WriteAheadLog;
      const searchIndex = yield* SearchIndex;
      const threadCounts = yield* SubscriptionRef.make<ReadonlyMap<string, number>>(new Map());
      const announceThread = (chatId: string) =>
        SubscriptionRef.update(threadCounts, (counts) =>
          new Map(counts).set(chatId, (counts.get(chatId) ?? 0) + 1),
        );
      const threadChanges = (chatId: string) =>
        SubscriptionRef.changes(threadCounts).pipe(
          Stream.map((counts) => counts.get(chatId) ?? 0),
          Stream.changes,
        );

      const choiceColumn = sql`
        IIF(
          model IS NULL,
          NULL,
          json_object('provider', provider, 'model', model, 'effort', effort)
        ) AS choice
      `;

      const decodeChats = decodeRows(ChatRow);
      const findChats = sql`
        SELECT id, kind, title, ${choiceColumn}, updated_at, unread,
          (SELECT status FROM messages WHERE messages.id = chats.last_message_id) AS last_status
        FROM chats
        ORDER BY updated_at DESC
      `.pipe(decodeChats);

      const decodeTexts = decodeRows(Schema.Struct({ text: Schema.String }));
      const findLastText = (chatId: string) =>
        sql`
          SELECT messages.text
          FROM chats JOIN messages ON messages.id = chats.last_message_id
          WHERE chats.id = ${chatId}
        `.pipe(decodeTexts);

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
      const selectMessages = (thread: Statement.Fragment) =>
        sql`
          ${thread}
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

      const findPage = (chatId: string, beforeId: string | null) =>
        selectMessages(
          walkThread(
            sql,
            beforeId === null
              ? sql`SELECT last_message_id, 0 FROM chats WHERE id = ${chatId}`
              : sql`SELECT parent_id, 0 FROM messages WHERE id = ${beforeId} AND chat_id = ${chatId}`,
            sql`thread.depth < ${messagePageSize}`,
          ),
        ).pipe(
          Effect.map((rows): MessagePage => {
            const hasOlder = rows.length > messagePageSize;
            return { messages: hasOlder ? rows.slice(1) : rows, hasOlder };
          }),
        );

      const findMessagesAfter = (chatId: string, afterId: string | null) =>
        selectMessages(
          walkThread(
            sql,
            sql`
              SELECT last_message_id, 0 FROM chats
              WHERE id = ${chatId} AND last_message_id IS NOT ${afterId}
            `,
            sql`messages.parent_id IS NOT ${afterId}`,
          ),
        );

      const findMessage = (chatId: string, messageId: string) =>
        selectMessages(sql`
          WITH thread (id, depth) AS (
            SELECT id, 0 FROM messages WHERE id = ${messageId} AND chat_id = ${chatId}
          )
        `);

      const decodeSnapshots = decodeRows(KnowledgeSnapshot);
      const findSharedKnowledge = (chatId: string) =>
        sql`
          ${withThread(sql, chatId)}
          SELECT message_knowledge.document_id, message_knowledge.role,
            message_knowledge.name, message_knowledge.text
          FROM thread
          JOIN message_knowledge ON message_knowledge.message_id = thread.id
          WHERE message_knowledge.reused = 0
          ORDER BY thread.depth DESC, message_knowledge.position
        `.pipe(decodeSnapshots);

      const findPendingKnowledge = (chatId: string) =>
        sql`
          SELECT document_id, role, name, text
          FROM message_knowledge
          WHERE chat_id = ${chatId} AND message_id IS NULL
          ORDER BY position
        `.pipe(decodeSnapshots);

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
        lastText: (chatId) =>
          findLastText(chatId).pipe(
            Effect.map(([row]) => row?.text ?? null),
            runQuery,
          ),
        findHead: (chatId) =>
          findChatHead(chatId).pipe(
            Effect.map(([head]) => head ?? null),
            runQuery,
          ),
        messages: (chatId) => selectMessages(withThread(sql, chatId)).pipe(runQuery),
        page: (chatId, beforeId) => findPage(chatId, beforeId).pipe(runQuery),
        messagesAfter: (chatId, afterId) => findMessagesAfter(chatId, afterId).pipe(runQuery),
        message: (chatId, messageId) =>
          findMessage(chatId, messageId).pipe(
            Effect.map(([message]) => message ?? null),
            runQuery,
          ),
        searchMessages: (match, messageIds, limit) =>
          sql`
            SELECT messages.id
            FROM message_search
            JOIN messages ON messages.rowid = message_search.rowid
            WHERE message_search MATCH ${match}
              AND messages.id IN (SELECT value FROM json_each(${JSON.stringify(messageIds)}))
            ORDER BY bm25(message_search)
            LIMIT ${limit}
          `.pipe(
            decodeIds,
            Effect.map((rows) => rows.map(({ id }) => id)),
            runQuery,
          ),
        pendingKnowledge: (chatId) => findPendingKnowledge(chatId).pipe(runQuery),
        knowledge: (chatId) =>
          threadChanges(chatId).pipe(
            Stream.mapEffect(() =>
              Effect.all({
                shared: findSharedKnowledge(chatId),
                pending: findPendingKnowledge(chatId),
              }).pipe(runQuery),
            ),
          ),
        threadChanges,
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
            yield* searchIndex.index(chatSearchEntry(row));
            yield* insertMessages(id, null, messages, choice);
            yield* insertKnowledge(id, null, pendingKnowledge);
          }).pipe(sql.withTransaction, Effect.tap(announceThread(id)), runQuery),
        append: (chatId, messages, choice) =>
          Effect.gen(function* () {
            const [chat] = yield* sql`
              SELECT last_message_id FROM chats WHERE id = ${chatId}
            `.pipe(decodeLastMessageIds);
            if (!chat) return yield* Effect.die(new Error(`Chat ${chatId} does not exist`));
            yield* continueChat(chatId, chat.lastMessageId, messages, choice);
            return chat.lastMessageId;
          }).pipe(sql.withTransaction, Effect.tap(announceThread(chatId)), runQuery),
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
          }).pipe(sql.withTransaction, Effect.tap(announceThread(chatId)), runQuery),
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
            return first.parentId;
          }).pipe(
            sql.withTransaction,
            Effect.tap(writeAheadLog.truncate),
            Effect.tap(announceThread(chatId)),
            runQuery,
          ),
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
            const versionIds = [...versions.map(({ id }) => id), reply.id];
            return { afterId: prompt.id, reply: { ...reply, versionIds } };
          }).pipe(sql.withTransaction, Effect.tap(announceThread(chatId)), runQuery),
        selectVersion: (chatId, messageId) =>
          Effect.gen(function* () {
            const [version] = yield* sql`
              SELECT version.parent_id
              FROM chats
              JOIN messages AS latest ON latest.id = chats.last_message_id
              JOIN messages AS version ON version.parent_id = latest.parent_id
              WHERE chats.id = ${chatId} AND version.id = ${messageId}
            `.pipe(decodeParentIds);
            if (!version) {
              return yield* Effect.die(
                new Error(`Can't select version ${messageId} in chat ${chatId}`),
              );
            }
            yield* sql`UPDATE chats SET last_message_id = ${messageId} WHERE id = ${chatId}`;
            return version.parentId;
          }).pipe(sql.withTransaction, Effect.tap(announceThread(chatId)), runQuery),
        trySaveReply: (reply) =>
          Effect.gen(function* () {
            const { id, status, steps, text, error, endedAt, waitedMs } = reply;
            const [saved] = yield* sql`
              UPDATE messages
              SET status = ${status}, steps = ${encodeSteps(steps)},
                text = ${text}, error = ${error}, ended_at = ${endedAt}, waited_ms = ${waitedMs}
              WHERE id = ${id} AND status = 'streaming'
              RETURNING chat_id
            `.pipe(decodeChatIds);
            if (saved && endedAt !== null) {
              yield* sql`
                UPDATE chats SET updated_at = ${endedAt}, unread = ${Number(endsUnread(reply))}
                WHERE id = ${saved.chatId}
              `;
            }
            return saved !== undefined;
          }).pipe(sql.withTransaction),
        markRead: (chatId) =>
          sql`UPDATE chats SET unread = 0 WHERE id = ${chatId}`.pipe(Effect.asVoid, runQuery),
        delete: (chatIds) =>
          Effect.andThen(
            sql`DELETE FROM chats WHERE ${sql.in("id", chatIds)}`,
            searchIndex.remove(chatIds),
          ).pipe(sql.withTransaction, Effect.andThen(writeAheadLog.truncate), runQuery),
        interruptUnfinishedReplies: Effect.andThen(
          sql`
            UPDATE chats SET unread = 1
            WHERE id IN (SELECT chat_id FROM messages WHERE status = 'streaming')
          `,
          sql`UPDATE messages SET status = 'interrupted' WHERE status = 'streaming'`,
        ).pipe(sql.withTransaction, Effect.asVoid, runQuery),
      });
    }),
  );
}
