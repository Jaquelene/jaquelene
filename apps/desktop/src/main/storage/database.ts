import { SqliteClient, SqliteMigrator } from "@effect/sql-sqlite-node";
import { Effect, Layer, Schema, String } from "effect";
import { Migrator, SqlClient } from "effect/sql";
import { NamedAsset } from "#bridge/assets.ts";
import { Chat } from "#bridge/chats.ts";
import { Document } from "#bridge/documents.ts";
import { Scenario } from "#bridge/scenarios.ts";
import { fileSearchEntry } from "#main/assets/assets.ts";
import { chatSearchEntry } from "#main/chats/chat-store.ts";
import { documentSearchEntry } from "#main/documents/document-store.ts";
import { scenarioSearchEntry } from "#main/scenarios/scenario-store.ts";
import { indexEntry } from "#main/search/search-index.ts";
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

interface SearchSource {
  readonly table: string;
  readonly indexedColumns: ReadonlyArray<string>;
  readonly entry: (row: string) => { kind: string; title: string; body: string };
}

const indexForSearch = Effect.fnUntraced(function* ({
  table,
  indexedColumns,
  entry,
}: SearchSource) {
  const sql = yield* SqlClient.SqlClient;
  const keyOf = (row: string) =>
    `(SELECT key FROM search_entries WHERE kind = ${entry(row).kind} AND id = ${row}.id)`;
  const added = entry("new");
  yield* sql.unsafe(`
    CREATE TRIGGER search_${table}_insert AFTER INSERT ON ${table} BEGIN
      INSERT INTO search_entries (kind, id) VALUES (${added.kind}, new.id);
      INSERT INTO search_index (rowid, title, body)
      VALUES (${keyOf("new")}, ${added.title}, ${added.body});
    END
  `);
  yield* sql.unsafe(`
    CREATE TRIGGER search_${table}_update AFTER UPDATE OF ${indexedColumns.join(", ")} ON ${table} BEGIN
      UPDATE search_index SET title = ${added.title}, body = ${added.body}
      WHERE rowid = ${keyOf("new")};
    END
  `);
  yield* sql.unsafe(`
    CREATE TRIGGER search_${table}_delete AFTER DELETE ON ${table} BEGIN
      DELETE FROM search_index WHERE rowid = ${keyOf("old")};
      DELETE FROM search_entries WHERE kind = ${entry("old").kind} AND id = old.id;
    END
  `);
  const existing = entry(table);
  yield* sql.unsafe(
    `INSERT INTO search_entries (kind, id) SELECT ${existing.kind}, id FROM ${table}`,
  );
  yield* sql.unsafe(`
    INSERT INTO search_index (rowid, title, body)
    SELECT ${keyOf(table)}, ${existing.title}, ${existing.body} FROM ${table}
  `);
});

const migrations = Migrator.fromRecord({
  "0001_schema": Effect.gen(function* () {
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
      CREATE TABLE usage (
        id TEXT PRIMARY KEY,
        kind TEXT NOT NULL,
        provider TEXT NOT NULL,
        model TEXT NOT NULL,
        upstream_provider TEXT,
        generation_id TEXT,
        chat_id TEXT NOT NULL,
        message_id TEXT NOT NULL,
        input_characters INTEGER,
        input_tokens INTEGER,
        cached_input_tokens INTEGER,
        cache_write_tokens INTEGER,
        output_tokens INTEGER,
        reasoning_tokens INTEGER,
        cost REAL,
        outcome TEXT,
        failure_reason TEXT,
        created_at INTEGER NOT NULL
      )
    `;
    yield* sql`CREATE INDEX usage_created_at ON usage (created_at)`;
    yield* sql`CREATE INDEX usage_model ON usage (provider, model)`;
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
      CREATE TABLE documents (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        text TEXT NOT NULL,
        folder TEXT,
        updated_at INTEGER NOT NULL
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
      CREATE TABLE assets (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        mime TEXT NOT NULL,
        width INTEGER NOT NULL,
        height INTEGER NOT NULL,
        created_at INTEGER NOT NULL
      )
    `;
    yield* sql`
      CREATE TABLE campaign_setups (
        id INTEGER PRIMARY KEY,
        world_id TEXT REFERENCES documents (id) ON DELETE SET NULL,
        pc_id TEXT REFERENCES documents (id) ON DELETE SET NULL,
        narrator_id TEXT REFERENCES documents (id) ON DELETE SET NULL,
        opening_id TEXT REFERENCES documents (id) ON DELETE SET NULL
      )
    `;
    yield* sql`
      CREATE TABLE campaign_narrators (
        chat_id TEXT PRIMARY KEY REFERENCES chats (id) ON DELETE CASCADE,
        narrator_id TEXT NOT NULL REFERENCES documents (id) ON DELETE CASCADE
      )
    `;
    yield* sql`
      CREATE TABLE campaign_covers (
        chat_id TEXT PRIMARY KEY REFERENCES chats (id) ON DELETE CASCADE,
        asset_id TEXT NOT NULL REFERENCES assets (id) ON DELETE CASCADE
      )
    `;
  }),
  "0002_scenarios": Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient;
    yield* sql`
      CREATE TABLE scenarios (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        description TEXT NOT NULL,
        world_id TEXT REFERENCES documents (id) ON DELETE SET NULL,
        character_id TEXT REFERENCES documents (id) ON DELETE SET NULL,
        narrator_id TEXT REFERENCES documents (id) ON DELETE SET NULL,
        opening_id TEXT REFERENCES documents (id) ON DELETE SET NULL,
        updated_at INTEGER NOT NULL
      )
    `;
    yield* sql`
      CREATE TABLE campaigns (
        chat_id TEXT PRIMARY KEY REFERENCES chats (id) ON DELETE CASCADE,
        scenario_id TEXT REFERENCES scenarios (id) ON DELETE SET NULL,
        narrator_id TEXT REFERENCES documents (id) ON DELETE SET NULL
      )
    `;
    yield* sql`
      INSERT INTO campaigns (chat_id, narrator_id)
      SELECT chats.id, campaign_narrators.narrator_id
      FROM chats LEFT JOIN campaign_narrators ON campaign_narrators.chat_id = chats.id
      WHERE chats.kind = 'campaign'
    `;
    yield* sql`DROP TABLE campaign_narrators`;
    yield* sql`DROP TABLE campaign_setups`;
    yield* sql`UPDATE message_knowledge SET role = 'character' WHERE role = 'pc'`;
  }),
  "0003_scenario_covers": Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient;
    yield* sql`
      ALTER TABLE scenarios ADD COLUMN cover_id TEXT REFERENCES assets (id) ON DELETE SET NULL
    `;
    yield* sql`DROP TABLE campaign_covers`;
  }),
  "0004_search": Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient;
    yield* sql`
      CREATE TABLE search_entries (
        key INTEGER PRIMARY KEY,
        kind TEXT NOT NULL,
        id TEXT NOT NULL,
        UNIQUE (kind, id)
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
    yield* indexForSearch({
      table: "documents",
      indexedColumns: ["name", "text"],
      entry: (row) => ({ kind: "'document'", title: `${row}.name`, body: `${row}.text` }),
    });
    yield* indexForSearch({
      table: "chats",
      indexedColumns: ["title"],
      entry: (row) => ({ kind: `${row}.kind`, title: `${row}.title`, body: "''" }),
    });
  }),
  "0005_plain_text_search": Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient;
    for (const table of ["documents", "chats"]) {
      for (const change of ["insert", "update", "delete"]) {
        yield* sql.unsafe(`DROP TRIGGER search_${table}_${change}`);
      }
    }
    yield* sql`DROP TABLE search_index`;
    yield* sql`DROP TABLE search_entries`;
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
    const documents = yield* sql`SELECT id, name, text FROM documents`.pipe(decodeRows(Document));
    const chats = yield* sql`SELECT kind, id, title FROM chats`.pipe(
      decodeRows(Chat.mapFields(({ kind, id, title }) => ({ kind, id, title }))),
    );
    yield* Effect.forEach(
      [...documents.map(documentSearchEntry), ...chats.map(chatSearchEntry)],
      (entry) => indexEntry(sql, entry),
      { discard: true },
    );
  }),
  "0006_search_files_and_scenarios": Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient;
    const files = yield* sql`SELECT id, name FROM assets`.pipe(decodeRows(NamedAsset));
    const scenarios = yield* sql`SELECT id, title, description FROM scenarios`.pipe(
      decodeRows(Scenario.mapFields(({ id, title, description }) => ({ id, title, description }))),
    );
    yield* Effect.forEach(
      [...files.map(fileSearchEntry), ...scenarios.map(scenarioSearchEntry)],
      (entry) => indexEntry(sql, entry),
      { discard: true },
    );
  }),
  "0007_unread_chats": Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient;
    yield* sql`ALTER TABLE chats ADD COLUMN unread INTEGER NOT NULL DEFAULT 0`;
  }),
  "0008_secure_message_search": Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient;
    yield* sql`INSERT INTO message_search (message_search, rank) VALUES ('secure-delete', 1)`;
    yield* sql`INSERT INTO message_search (message_search) VALUES ('rebuild')`;
  }),
  "0009_scenario_artwork": Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient;
    yield* sql`
      ALTER TABLE scenarios ADD COLUMN banner_id TEXT REFERENCES assets (id) ON DELETE SET NULL
    `;
    yield* sql`
      ALTER TABLE scenarios ADD COLUMN icon_id TEXT REFERENCES assets (id) ON DELETE SET NULL
    `;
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
