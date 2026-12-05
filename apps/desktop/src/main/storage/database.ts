import { rename } from "node:fs/promises";
import { SqliteClient, SqliteMigrator } from "@effect/sql-sqlite-node";
import { Effect, Layer, Schema, String } from "effect";
import { Migrator, SqlClient } from "effect/sql";
import { dataPath } from "#main/storage/data-file.ts";
import { decodeRows } from "#main/storage/decode-rows.ts";
import { nullIfMissing } from "#main/storage/storage-error.ts";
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
  "0008_schema": Effect.gen(function* () {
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
      CREATE TABLE scenarios (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        description TEXT NOT NULL,
        cover_id TEXT REFERENCES assets (id) ON DELETE SET NULL,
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
  "0009_usage_by_message": Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient;
    yield* sql`CREATE INDEX usage_message ON usage (message_id)`;
  }),
  "0010_scenario_artwork": Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient;
    yield* sql`
      ALTER TABLE scenarios ADD COLUMN banner_id TEXT REFERENCES assets (id) ON DELETE SET NULL
    `;
    yield* sql`
      ALTER TABLE scenarios ADD COLUMN icon_id TEXT REFERENCES assets (id) ON DELETE SET NULL
    `;
  }),
  "0011_settings": Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient;
    yield* sql`CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)`;
  }),
  "0012_campaign_settings": Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient;
    yield* sql`
      CREATE TABLE campaign_settings (
        chat_id TEXT NOT NULL REFERENCES campaigns (chat_id) ON DELETE CASCADE,
        key TEXT NOT NULL,
        value TEXT NOT NULL,
        PRIMARY KEY (chat_id, key)
      )
    `;
  }),
  "0013_harness_sessions": Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient;
    yield* sql`
      CREATE TABLE harness_sessions (
        chat_id TEXT NOT NULL REFERENCES chats (id) ON DELETE CASCADE,
        provider TEXT NOT NULL,
        session TEXT NOT NULL,
        through_id TEXT NOT NULL,
        instructions_hash TEXT NOT NULL,
        PRIMARY KEY (chat_id, provider)
      )
    `;
  }),
  "0014_harness_session_replies": Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient;
    yield* sql`ALTER TABLE harness_sessions ADD COLUMN replies TEXT NOT NULL DEFAULT '[]'`;
    yield* sql`UPDATE harness_sessions SET replies = json_array(through_id)`;
    yield* sql`ALTER TABLE harness_sessions DROP COLUMN through_id`;
  }),
  "0015_usage_context_window": Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient;
    yield* sql`ALTER TABLE usage ADD COLUMN context_window INTEGER`;
  }),
  "0016_protagonist": Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient;
    yield* sql`ALTER TABLE scenarios RENAME COLUMN character_id TO protagonist_id`;
    yield* sql`UPDATE message_knowledge SET role = 'protagonist' WHERE role = 'character'`;
  }),
  "0017_scenario_text_limits": Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient;
    yield* sql`
      UPDATE scenarios
      SET title = substr(title, 1, 80), description = substr(description, 1, 300)
    `;
  }),
  "0018_usage_outside_chats": Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient;
    yield* sql`
      CREATE TABLE usage_outside_chats (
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
    yield* sql`
      INSERT INTO usage_outside_chats (
        id, kind, provider, model, upstream_provider, generation_id, chat_id, message_id,
        input_characters, input_tokens, cached_input_tokens, cache_write_tokens, output_tokens,
        reasoning_tokens, cost, outcome, failure_reason, created_at, context_window
      )
      SELECT
        id, kind, provider, model, upstream_provider, generation_id, chat_id, message_id,
        input_characters, input_tokens, cached_input_tokens, cache_write_tokens, output_tokens,
        reasoning_tokens, cost, outcome, failure_reason, created_at, context_window
      FROM usage
    `;
    yield* sql`DROP TABLE usage`;
    yield* sql`ALTER TABLE usage_outside_chats RENAME TO usage`;
    yield* sql`CREATE INDEX usage_created_at ON usage (created_at)`;
    yield* sql`CREATE INDEX usage_model ON usage (provider, model)`;
    yield* sql`CREATE INDEX usage_message ON usage (message_id)`;
  }),
  "0019_asset_source": Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient;
    yield* sql`ALTER TABLE assets ADD COLUMN source TEXT NOT NULL DEFAULT 'imported'`;
    yield* sql`
      UPDATE assets SET source = 'generated'
      WHERE id IN (
        SELECT step.value ->> '$.assetId'
        FROM messages JOIN json_each(messages.steps) AS step
        WHERE messages.steps LIKE '%"GenerateImage"%'
          AND step.value ->> '$._tag' = 'GenerateImage'
      )
    `;
  }),
  "0020_asset_provenance": Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient;
    yield* sql`
      CREATE TABLE asset_provenance (
        asset_id TEXT PRIMARY KEY REFERENCES assets (id) ON DELETE CASCADE,
        prompt TEXT,
        provider TEXT,
        model TEXT,
        reference_ids TEXT NOT NULL DEFAULT '[]',
        chat_id TEXT REFERENCES chats (id) ON DELETE SET NULL
      )
    `;
    yield* sql`
      INSERT OR IGNORE INTO asset_provenance (asset_id, provider, model, reference_ids, chat_id)
      SELECT
        assets.id,
        COALESCE(usage.provider, messages.provider),
        COALESCE(usage.model, messages.model),
        COALESCE(step.value -> '$.references', '[]'),
        messages.chat_id
      FROM messages
      JOIN json_each(messages.steps) AS step
      JOIN assets ON assets.id = step.value ->> '$.assetId'
      LEFT JOIN usage ON usage.kind = 'image'
        AND usage.chat_id = messages.chat_id
        AND usage.message_id IN (messages.id, messages.parent_id)
      WHERE messages.steps LIKE '%"GenerateImage"%'
        AND step.value ->> '$._tag' = 'GenerateImage'
      ORDER BY messages.created_at
    `;
    yield* sql`
      INSERT OR IGNORE INTO asset_provenance (asset_id)
      SELECT id FROM assets WHERE source = 'generated'
    `;
    yield* sql`ALTER TABLE assets DROP COLUMN source`;
  }),
  "0021_files": Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient;
    const toFileLinks = (column: string) =>
      sql`replace(replace(${sql(column)}, '](document:', '](file:'), '](asset:', '](file:')`;
    const rewriteLinks = (table: string, column: string) =>
      sql`
        UPDATE ${sql(table)} SET ${sql(column)} = ${toFileLinks(column)}
        WHERE ${sql(column)} LIKE '%](document:%' OR ${sql(column)} LIKE '%](asset:%'
      `;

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
      CREATE TABLE image_provenance (
        file_id TEXT PRIMARY KEY REFERENCES image_contents (file_id) ON DELETE CASCADE,
        prompt TEXT,
        provider TEXT,
        model TEXT,
        reference_ids TEXT NOT NULL DEFAULT '[]',
        chat_id TEXT REFERENCES chats (id) ON DELETE SET NULL
      )
    `;

    yield* sql`
      INSERT INTO folders (id, name)
      SELECT lower(hex(randomblob(16))), folder FROM documents
      WHERE folder IS NOT NULL GROUP BY folder
    `;
    yield* sql`
      INSERT INTO files (id, kind, name, folder_id, created_at, updated_at)
      SELECT documents.id, 'document', documents.name, folders.id, updated_at, updated_at
      FROM documents LEFT JOIN folders ON folders.name = documents.folder
    `;
    yield* sql`
      INSERT INTO document_contents (file_id, text) SELECT id, ${toFileLinks("text")} FROM documents
    `;
    yield* sql`
      INSERT INTO files (id, kind, name, folder_id, created_at, updated_at)
      SELECT id, 'image', name, NULL, created_at, created_at FROM assets
    `;
    yield* sql`
      INSERT INTO image_contents (file_id, blob_id, mime, width, height)
      SELECT id, id, mime, width, height FROM assets
    `;
    yield* sql`
      INSERT INTO image_provenance (file_id, prompt, provider, model, reference_ids, chat_id)
      SELECT asset_id, prompt, provider, model, reference_ids, chat_id FROM asset_provenance
    `;

    yield* sql`
      CREATE TABLE scenarios_next (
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
      INSERT INTO scenarios_next (
        id, title, description, cover_id, banner_id, icon_id,
        world_id, protagonist_id, narrator_id, opening_id, updated_at
      )
      SELECT
        id, title, description, cover_id, banner_id, icon_id,
        world_id, protagonist_id, narrator_id, opening_id, updated_at
      FROM scenarios
    `;
    yield* sql`
      CREATE TABLE campaigns_next (
        chat_id TEXT PRIMARY KEY REFERENCES chats (id) ON DELETE CASCADE,
        scenario_id TEXT REFERENCES scenarios_next (id) ON DELETE SET NULL,
        narrator_id TEXT REFERENCES document_contents (file_id) ON DELETE SET NULL
      )
    `;
    yield* sql`
      INSERT INTO campaigns_next (chat_id, scenario_id, narrator_id)
      SELECT chat_id, scenario_id, narrator_id FROM campaigns
    `;
    yield* sql`
      CREATE TABLE campaign_settings_next (
        chat_id TEXT NOT NULL REFERENCES campaigns_next (chat_id) ON DELETE CASCADE,
        key TEXT NOT NULL,
        value TEXT NOT NULL,
        PRIMARY KEY (chat_id, key)
      )
    `;
    yield* sql`
      INSERT INTO campaign_settings_next (chat_id, key, value)
      SELECT chat_id, key, value FROM campaign_settings
    `;
    yield* sql`DROP TABLE campaign_settings`;
    yield* sql`DROP TABLE campaigns`;
    yield* sql`DROP TABLE scenarios`;
    yield* sql`DROP TABLE asset_provenance`;
    yield* sql`DROP TABLE documents`;
    yield* sql`DROP TABLE assets`;
    yield* sql`ALTER TABLE scenarios_next RENAME TO scenarios`;
    yield* sql`ALTER TABLE campaigns_next RENAME TO campaigns`;
    yield* sql`ALTER TABLE campaign_settings_next RENAME TO campaign_settings`;

    yield* rewriteLinks("messages", "text");
    yield* rewriteLinks("messages", "steps");
    yield* rewriteLinks("drafts", "text");
    yield* rewriteLinks("message_knowledge", "text");
    yield* rewriteLinks("compactions", "summary");
    yield* sql`UPDATE search_entries SET kind = 'image' WHERE kind = 'file'`;

    yield* Effect.promise(() => nullIfMissing(rename(dataPath("assets"), dataPath("blobs"))));
  }),
  "0022_file_provenance": Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient;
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
      INSERT INTO file_provenance (file_id, chat_id, prompt, provider, model, reference_ids)
      SELECT file_id, chat_id, prompt, provider, model, reference_ids FROM image_provenance
    `;
    yield* sql`DROP TABLE image_provenance`;
  }),
  "0023_file_tools": Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient;
    yield* sql`
      UPDATE messages SET steps = (
        SELECT json_group_array(json(CASE
          WHEN step ->> '$._tag' = 'SearchDocuments'
            THEN json_set(step, '$._tag', 'SearchFiles')
          WHEN step ->> '$._tag' = 'ViewImage'
            THEN json_set(json_remove(step, '$.assetId'),
              '$._tag', 'ReadFile', '$.id', step ->> '$.assetId', '$.kind', 'image')
          WHEN step ->> '$._tag' = 'GenerateImage' AND step ->> '$.assetId' IS NOT NULL
            THEN json_set(json_remove(step, '$.assetId'), '$.id', step ->> '$.assetId')
          WHEN step ->> '$._tag' = 'ReadDocument' AND chats.kind = 'assistant'
            THEN json_set(step, '$._tag', 'ReadFile', '$.kind', 'document')
          ELSE step
        END))
        FROM (SELECT value AS step FROM json_each(messages.steps) ORDER BY key)
      )
      FROM chats
      WHERE chats.id = messages.chat_id
        AND (messages.steps LIKE '%"SearchDocuments"%' OR messages.steps LIKE '%"ViewImage"%'
          OR messages.steps LIKE '%"GenerateImage"%' OR messages.steps LIKE '%"ReadDocument"%')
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
