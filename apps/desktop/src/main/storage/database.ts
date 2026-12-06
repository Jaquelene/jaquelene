import { SqliteClient, SqliteMigrator } from "@effect/sql-sqlite-node";
import { Effect, Layer, Schema, String } from "effect";
import { Migrator, SqlClient } from "effect/sql";
import { dataPath } from "#main/storage/data-file.ts";
import { decodeRows } from "#main/storage/decode-rows.ts";
import { WriteAheadLog } from "#main/storage/write-ahead-log.ts";

const databaseName = "jaquelene.db";

export function isDatabaseFile(name: string) {
  return name === databaseName || name.startsWith(`${databaseName}-`);
}

const TableSize = Schema.Struct({ name: Schema.String, bytes: Schema.Number });
export type TableSize = typeof TableSize.Type;

export const measureTables = Effect.flatMap(SqlClient.SqlClient, (sql) =>
  sql`
    SELECT schema.tbl_name AS name, sum(stat.pgsize) AS bytes
    FROM dbstat AS stat JOIN sqlite_schema AS schema ON schema.name = stat.name
    WHERE stat.aggregate = TRUE
    GROUP BY schema.tbl_name
  `.pipe(decodeRows(TableSize)),
);

export const countChanges = Effect.flatMap(SqlClient.SqlClient, (sql) =>
  sql`SELECT total_changes() AS count`.pipe(
    decodeRows(Schema.Struct({ count: Schema.Number })),
    Effect.map(([{ count }]) => count),
  ),
);

const migrations = Migrator.fromRecord({
  "0022_schema": Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient;
    yield* sql`
      CREATE TABLE chats (
        id TEXT PRIMARY KEY,
        kind TEXT NOT NULL,
        title TEXT NOT NULL,
        provider TEXT,
        model TEXT,
        effort TEXT,
        last_message_id TEXT,
        updated_at INTEGER NOT NULL,
        unread INTEGER NOT NULL DEFAULT 0
      )
    `;
    yield* sql`
      CREATE TABLE messages (
        id TEXT PRIMARY KEY,
        chat_id TEXT NOT NULL REFERENCES chats (id) ON DELETE CASCADE,
        parent_id TEXT REFERENCES messages (id),
        role TEXT NOT NULL,
        status TEXT NOT NULL,
        steps TEXT NOT NULL,
        text TEXT NOT NULL,
        image_ids TEXT NOT NULL,
        error TEXT,
        provider TEXT,
        model TEXT,
        effort TEXT,
        created_at INTEGER NOT NULL,
        ended_at INTEGER,
        waited_ms INTEGER NOT NULL
      )
    `;
    yield* sql`CREATE INDEX messages_chat_id ON messages (chat_id)`;
    yield* sql`CREATE INDEX messages_parent_id ON messages (parent_id)`;
    yield* sql`
      CREATE VIRTUAL TABLE message_search USING fts5(
        text,
        content = 'messages',
        content_rowid = 'rowid',
        tokenize = 'unicode61 remove_diacritics 2'
      )
    `;
    yield* sql`
      CREATE TRIGGER message_search_insert AFTER INSERT ON messages BEGIN
        INSERT INTO message_search (rowid, text) VALUES (new.rowid, new.text);
      END
    `;
    yield* sql`INSERT INTO message_search (message_search, rank) VALUES ('secure-delete', 1)`;
    yield* sql`
      CREATE TRIGGER message_search_delete AFTER DELETE ON messages BEGIN
        INSERT INTO message_search (message_search, rowid, text)
        VALUES ('delete', old.rowid, old.text);
      END
    `;
    yield* sql`
      CREATE TRIGGER message_search_update AFTER UPDATE OF text ON messages BEGIN
        INSERT INTO message_search (message_search, rowid, text)
        VALUES ('delete', old.rowid, old.text);
        INSERT INTO message_search (rowid, text) VALUES (new.rowid, new.text);
      END
    `;
    yield* sql`
      CREATE TABLE drafts (
        chat_id TEXT PRIMARY KEY REFERENCES chats (id) ON DELETE CASCADE,
        text TEXT NOT NULL,
        image_ids TEXT NOT NULL
      )
    `;
    yield* sql`
      CREATE TABLE events (
        id INTEGER PRIMARY KEY,
        chat_id TEXT NOT NULL REFERENCES chats (id) ON DELETE CASCADE,
        action TEXT NOT NULL,
        created_at INTEGER NOT NULL
      )
    `;
    yield* sql`CREATE INDEX events_chat_id ON events (chat_id)`;
    yield* sql`
      CREATE TABLE compactions (
        through_id TEXT PRIMARY KEY REFERENCES messages (id) ON DELETE CASCADE,
        run_id TEXT,
        summary TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        trigger TEXT NOT NULL,
        covered INTEGER NOT NULL,
        tokens_before INTEGER NOT NULL,
        tokens_after INTEGER NOT NULL,
        provider TEXT NOT NULL,
        model TEXT NOT NULL
      )
    `;
    yield* sql`
      CREATE TABLE message_knowledge (
        chat_id TEXT NOT NULL REFERENCES chats (id) ON DELETE CASCADE,
        message_id TEXT REFERENCES messages (id) ON DELETE CASCADE,
        position INTEGER NOT NULL,
        document_id TEXT NOT NULL,
        role TEXT,
        name TEXT NOT NULL,
        text TEXT NOT NULL,
        reused INTEGER NOT NULL
      )
    `;
    yield* sql`CREATE INDEX message_knowledge_message_id ON message_knowledge (message_id)`;
    yield* sql`CREATE INDEX message_knowledge_chat_id ON message_knowledge (chat_id)`;
    yield* sql`
      CREATE TABLE assistant_attachments (
        chat_id TEXT NOT NULL REFERENCES chats (id) ON DELETE CASCADE,
        attachment TEXT NOT NULL,
        PRIMARY KEY (chat_id, attachment)
      )
    `;
    yield* sql`
      CREATE TABLE harness_sessions (
        chat_id TEXT NOT NULL REFERENCES chats (id) ON DELETE CASCADE,
        provider TEXT NOT NULL,
        session TEXT NOT NULL,
        instructions_hash TEXT NOT NULL,
        replies TEXT NOT NULL DEFAULT '[]',
        PRIMARY KEY (chat_id, provider)
      )
    `;
    yield* sql`
      CREATE TABLE usage (
        id TEXT PRIMARY KEY,
        kind TEXT NOT NULL,
        provider TEXT NOT NULL,
        model TEXT NOT NULL,
        upstream_provider TEXT,
        generation_id TEXT,
        chat_id TEXT,
        message_id TEXT,
        input_characters INTEGER,
        input_tokens INTEGER,
        cached_input_tokens INTEGER,
        cache_write_tokens INTEGER,
        output_tokens INTEGER,
        reasoning_tokens INTEGER,
        cost REAL,
        outcome TEXT,
        failure_reason TEXT,
        created_at INTEGER NOT NULL,
        context_window INTEGER
      )
    `;
    yield* sql`CREATE INDEX usage_created_at ON usage (created_at)`;
    yield* sql`CREATE INDEX usage_model ON usage (provider, model)`;
    yield* sql`CREATE INDEX usage_message ON usage (message_id)`;
    yield* sql`CREATE TABLE folders (id TEXT PRIMARY KEY, name TEXT NOT NULL UNIQUE)`;
    yield* sql`
      CREATE TABLE files (
        id TEXT PRIMARY KEY,
        kind TEXT NOT NULL,
        name TEXT NOT NULL,
        folder_id TEXT REFERENCES folders (id) ON DELETE SET NULL,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      )
    `;
    yield* sql`CREATE INDEX files_folder_id ON files (folder_id)`;
    yield* sql`
      CREATE TABLE document_contents (
        file_id TEXT PRIMARY KEY REFERENCES files (id) ON DELETE CASCADE,
        text TEXT NOT NULL
      )
    `;
    yield* sql`
      CREATE TABLE image_contents (
        file_id TEXT PRIMARY KEY REFERENCES files (id) ON DELETE CASCADE,
        blob_id TEXT NOT NULL,
        mime TEXT NOT NULL,
        width INTEGER NOT NULL,
        height INTEGER NOT NULL
      )
    `;
    yield* sql`CREATE INDEX image_contents_blob_id ON image_contents (blob_id)`;
    yield* sql`
      CREATE TABLE file_provenance (
        file_id TEXT PRIMARY KEY REFERENCES files (id) ON DELETE CASCADE,
        chat_id TEXT REFERENCES chats (id) ON DELETE SET NULL,
        prompt TEXT,
        provider TEXT,
        model TEXT,
        reference_ids TEXT NOT NULL DEFAULT '[]'
      )
    `;
    yield* sql`
      CREATE TABLE scenarios (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        description TEXT NOT NULL,
        cover_id TEXT REFERENCES image_contents (file_id) ON DELETE SET NULL,
        banner_id TEXT REFERENCES image_contents (file_id) ON DELETE SET NULL,
        icon_id TEXT REFERENCES image_contents (file_id) ON DELETE SET NULL,
        world_id TEXT REFERENCES document_contents (file_id) ON DELETE SET NULL,
        protagonist_id TEXT REFERENCES document_contents (file_id) ON DELETE SET NULL,
        narrator_id TEXT REFERENCES document_contents (file_id) ON DELETE SET NULL,
        opening_id TEXT REFERENCES document_contents (file_id) ON DELETE SET NULL,
        updated_at INTEGER NOT NULL
      )
    `;
    yield* sql`
      CREATE TABLE campaigns (
        chat_id TEXT PRIMARY KEY REFERENCES chats (id) ON DELETE CASCADE,
        scenario_id TEXT REFERENCES scenarios (id) ON DELETE SET NULL,
        narrator_id TEXT REFERENCES document_contents (file_id) ON DELETE SET NULL
      )
    `;
    yield* sql`
      CREATE TABLE campaign_settings (
        chat_id TEXT NOT NULL REFERENCES campaigns (chat_id) ON DELETE CASCADE,
        key TEXT NOT NULL,
        value TEXT NOT NULL,
        PRIMARY KEY (chat_id, key)
      )
    `;
    yield* sql`CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)`;
    yield* sql`
      CREATE TABLE search_entries (
        key INTEGER PRIMARY KEY,
        id TEXT NOT NULL UNIQUE,
        kind TEXT NOT NULL
      )
    `;
    yield* sql`
      CREATE VIRTUAL TABLE search_index USING fts5(
        title,
        body,
        tokenize = 'unicode61 remove_diacritics 2',
        prefix = '1 2 3'
      )
    `;
    yield* sql`INSERT INTO search_index (search_index, rank) VALUES ('secure-delete', 1)`;
  }),
  "0023_folder_tree": Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient;
    yield* sql`DROP TABLE folders`;
    yield* sql`
      CREATE TABLE folders (
        id TEXT PRIMARY KEY,
        parent_id TEXT REFERENCES folders (id) ON DELETE CASCADE,
        name TEXT NOT NULL,
        created_at INTEGER NOT NULL
      )
    `;
    yield* sql`CREATE INDEX folders_parent_id ON folders (parent_id)`;
  }),
  "0024_file_attachments": Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient;
    yield* sql`DELETE FROM assistant_attachments WHERE json_extract(attachment, '$._tag') = 'Document'`;
  }),
});

const layerPragmas = Layer.effectDiscard(
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient;
    yield* sql`PRAGMA secure_delete = ON`;
    yield* sql`PRAGMA busy_timeout = 0`;
  }),
);

export const layerDatabase = Layer.unwrap(
  Effect.sync(() => {
    const client = SqliteClient.layer({
      filename: dataPath(databaseName),
      transformQueryNames: String.camelToSnake,
      transformResultNames: String.snakeToCamel,
    });
    return WriteAheadLog.layer.pipe(
      Layer.provideMerge(layerPragmas),
      Layer.provideMerge(SqliteMigrator.layer({ loader: migrations })),
      Layer.provideMerge(client),
    );
  }),
);
