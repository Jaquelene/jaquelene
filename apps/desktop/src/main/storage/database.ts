import { SqliteClient, SqliteMigrator } from "@effect/sql-sqlite-node";
import { Effect, Layer, String } from "effect";
import { Migrator, SqlClient } from "effect/sql";
import { logFailure } from "#main/log.ts";
import { dataPath } from "#main/storage/data-file.ts";
import { WriteAheadLog } from "#main/storage/write-ahead-log.ts";

const databaseName = "jaquelene.db";

export function isDatabaseFile(name: string) {
  return name === databaseName || name.startsWith(`${databaseName}-`);
}

export interface TableSize {
  name: string;
  bytes: number;
}

export const measureTables = Effect.flatMap(
  SqlClient.SqlClient,
  (sql) => sql<TableSize>`
    SELECT schema.tbl_name AS name, sum(stat.pgsize) AS bytes
    FROM dbstat AS stat JOIN sqlite_schema AS schema ON schema.name = stat.name
    WHERE stat.aggregate = TRUE
    GROUP BY schema.tbl_name
  `,
);

export const countChanges = Effect.flatMap(SqlClient.SqlClient, (sql) =>
  Effect.map(sql<{ count: number }>`SELECT total_changes() AS count`, ([{ count }]) => count),
);

const migrations = Migrator.fromRecord({
  "0001_chats": Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient;
    yield* sql`
      CREATE TABLE chats (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        model TEXT NOT NULL,
        last_message_id TEXT NOT NULL,
        updated_at INTEGER NOT NULL
      )
    `;
    yield* sql`
      CREATE TABLE messages (
        id TEXT PRIMARY KEY,
        chat_id TEXT NOT NULL REFERENCES chats (id) ON DELETE CASCADE,
        parent_id TEXT REFERENCES messages (id),
        role TEXT NOT NULL,
        status TEXT NOT NULL,
        text TEXT NOT NULL,
        error TEXT,
        model TEXT NOT NULL,
        provider TEXT,
        generation_id TEXT,
        cost REAL,
        created_at INTEGER NOT NULL
      )
    `;
  }),
  "0002_providers_and_thinking": Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient;
    yield* sql`ALTER TABLE chats ADD COLUMN provider TEXT NOT NULL DEFAULT 'openrouter'`;
    yield* sql`ALTER TABLE chats ADD COLUMN effort TEXT`;
    yield* sql`ALTER TABLE messages RENAME COLUMN provider TO upstream_provider`;
    yield* sql`ALTER TABLE messages ADD COLUMN provider TEXT NOT NULL DEFAULT 'openrouter'`;
    yield* sql`ALTER TABLE messages ADD COLUMN effort TEXT`;
    yield* sql`ALTER TABLE messages ADD COLUMN thinking TEXT NOT NULL DEFAULT ''`;
  }),
  "0003_usage": Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient;
    yield* sql`
      CREATE TABLE usage (
        id TEXT PRIMARY KEY,
        provider TEXT NOT NULL,
        model TEXT NOT NULL,
        upstream_provider TEXT,
        generation_id TEXT,
        chat_id TEXT,
        message_id TEXT,
        input_tokens INTEGER,
        cached_input_tokens INTEGER,
        cache_write_tokens INTEGER,
        output_tokens INTEGER,
        reasoning_tokens INTEGER,
        cost REAL,
        created_at INTEGER NOT NULL
      )
    `;
    yield* sql`CREATE INDEX usage_created_at ON usage (created_at)`;
    yield* sql`
      INSERT INTO usage (
        id, provider, model, upstream_provider, generation_id, chat_id, message_id, cost, created_at
      )
      SELECT id, provider, model, upstream_provider, generation_id, chat_id, id, cost, created_at
      FROM messages
      WHERE generation_id IS NOT NULL OR cost IS NOT NULL
    `;
    yield* sql`ALTER TABLE messages DROP COLUMN upstream_provider`;
    yield* sql`ALTER TABLE messages DROP COLUMN generation_id`;
    yield* sql`ALTER TABLE messages DROP COLUMN cost`;
  }),
  "0004_message_indexes": Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient;
    yield* sql`CREATE INDEX messages_chat_id ON messages (chat_id)`;
    yield* sql`CREATE INDEX messages_parent_id ON messages (parent_id)`;
  }),
  "0005_notes": Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient;
    yield* sql`
      CREATE TABLE notes (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        text TEXT NOT NULL,
        updated_at INTEGER NOT NULL
      )
    `;
  }),
  "0006_drafts": Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient;
    yield* sql`
      CREATE TABLE drafts (
        chat_id TEXT UNIQUE REFERENCES chats (id) ON DELETE CASCADE,
        text TEXT NOT NULL
      )
    `;
  }),
  "0007_campaigns": Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient;
    yield* sql`DELETE FROM chats`;
    yield* sql`DROP TABLE drafts`;
    yield* sql`
      CREATE TABLE drafts (
        chat_id TEXT PRIMARY KEY REFERENCES chats (id) ON DELETE CASCADE,
        text TEXT NOT NULL
      )
    `;
    yield* sql`ALTER TABLE chats ALTER COLUMN provider DROP NOT NULL`;
    yield* sql`ALTER TABLE chats ALTER COLUMN model DROP NOT NULL`;
    yield* sql`ALTER TABLE chats ALTER COLUMN last_message_id DROP NOT NULL`;
    yield* sql`ALTER TABLE messages ALTER COLUMN provider DROP NOT NULL`;
    yield* sql`ALTER TABLE messages ALTER COLUMN model DROP NOT NULL`;
    yield* sql`
      CREATE TABLE campaign_notes (
        chat_id TEXT NOT NULL REFERENCES chats (id) ON DELETE CASCADE,
        note_id TEXT NOT NULL,
        position INTEGER NOT NULL,
        role TEXT NOT NULL,
        name TEXT NOT NULL,
        text TEXT NOT NULL,
        PRIMARY KEY (chat_id, note_id)
      )
    `;
    yield* sql`
      CREATE TABLE campaign_setups (
        id INTEGER PRIMARY KEY,
        world_id TEXT REFERENCES notes (id) ON DELETE SET NULL,
        instructions_id TEXT REFERENCES notes (id) ON DELETE SET NULL,
        opening_id TEXT REFERENCES notes (id) ON DELETE SET NULL
      )
    `;
  }),
  "0008_documents": Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient;
    yield* sql`ALTER TABLE notes RENAME TO documents`;
    yield* sql`ALTER TABLE campaign_notes RENAME TO campaign_documents`;
    yield* sql`ALTER TABLE campaign_documents RENAME COLUMN note_id TO document_id`;
    for (const table of ["documents", "campaign_documents", "messages", "drafts"]) {
      yield* sql`UPDATE ${sql(table)} SET text = replace(text, '](note:', '](document:')`;
    }
  }),
  "0009_agent": Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient;
    yield* sql`ALTER TABLE chats ADD COLUMN kind TEXT NOT NULL DEFAULT 'campaign'`;
    yield* sql`
      CREATE TABLE agent_context (
        chat_id TEXT NOT NULL REFERENCES chats (id) ON DELETE CASCADE,
        context TEXT NOT NULL,
        PRIMARY KEY (chat_id, context)
      )
    `;
  }),
  "0010_campaign_pc": Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient;
    yield* sql`ALTER TABLE campaign_setups ADD COLUMN pc_id TEXT REFERENCES documents (id) ON DELETE SET NULL`;
  }),
  "0011_message_steps": Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient;
    yield* sql`ALTER TABLE messages ADD COLUMN steps TEXT NOT NULL DEFAULT '[]'`;
  }),
  "0012_events": Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient;
    yield* sql`
      CREATE TABLE events (
        id INTEGER PRIMARY KEY,
        chat_id TEXT NOT NULL,
        chat_kind TEXT NOT NULL,
        action TEXT NOT NULL,
        created_at INTEGER NOT NULL
      )
    `;
    yield* sql`CREATE INDEX events_chat_id ON events (chat_id)`;
  }),
});

const eraseOldDeletedData = Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient;
  const [{ userVersion }] = yield* sql<{ userVersion: number }>`PRAGMA user_version`;
  if (userVersion > 0) return;
  yield* sql`VACUUM`;
  yield* sql`PRAGMA user_version = 1`;
}).pipe(Effect.catch((error) => logFailure("Couldn't erase old deleted data", error)));

const layerSecureDelete = Layer.effectDiscard(
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient;
    yield* sql`PRAGMA secure_delete = ON`;
    yield* eraseOldDeletedData;
  }),
);

const layerNonBlocking = Layer.effectDiscard(
  Effect.flatMap(SqlClient.SqlClient, (sql) => sql`PRAGMA busy_timeout = 0`),
);

export const layerDatabase = Layer.unwrap(
  Effect.sync(() => {
    const client = SqliteClient.layer({
      filename: dataPath(databaseName),
      transformQueryNames: String.camelToSnake,
      transformResultNames: String.snakeToCamel,
    });
    return WriteAheadLog.layer.pipe(
      Layer.provideMerge(layerNonBlocking),
      Layer.provideMerge(SqliteMigrator.layer({ loader: migrations })),
      Layer.provideMerge(layerSecureDelete),
      Layer.provideMerge(client),
    );
  }),
);
