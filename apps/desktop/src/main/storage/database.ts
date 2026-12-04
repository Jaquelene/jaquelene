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
        thinking TEXT NOT NULL,
        steps TEXT NOT NULL,
        text TEXT NOT NULL,
        error TEXT,
        provider TEXT,
        model TEXT,
        effort TEXT,
        created_at INTEGER NOT NULL
      )
    `;
    yield* sql`CREATE INDEX messages_chat_id ON messages (chat_id)`;
    yield* sql`CREATE INDEX messages_parent_id ON messages (parent_id)`;
    yield* sql`
      CREATE TABLE drafts (
        chat_id TEXT PRIMARY KEY REFERENCES chats (id) ON DELETE CASCADE,
        text TEXT NOT NULL
      )
    `;
    yield* sql`
      CREATE TABLE usage (
        id TEXT PRIMARY KEY,
        provider TEXT NOT NULL,
        model TEXT NOT NULL,
        upstream_provider TEXT,
        generation_id TEXT,
        chat_id TEXT NOT NULL,
        message_id TEXT NOT NULL,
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
      CREATE TABLE events (
        id INTEGER PRIMARY KEY,
        chat_id TEXT NOT NULL REFERENCES chats (id) ON DELETE CASCADE,
        action TEXT NOT NULL,
        created_at INTEGER NOT NULL
      )
    `;
    yield* sql`CREATE INDEX events_chat_id ON events (chat_id)`;
    yield* sql`
      CREATE TABLE documents (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        text TEXT NOT NULL,
        updated_at INTEGER NOT NULL
      )
    `;
    yield* sql`
      CREATE TABLE campaign_documents (
        chat_id TEXT NOT NULL REFERENCES chats (id) ON DELETE CASCADE,
        document_id TEXT NOT NULL,
        position INTEGER NOT NULL,
        role TEXT NOT NULL,
        name TEXT NOT NULL,
        text TEXT NOT NULL,
        PRIMARY KEY (chat_id, document_id)
      )
    `;
    yield* sql`
      CREATE TABLE campaign_setups (
        id INTEGER PRIMARY KEY,
        world_id TEXT REFERENCES documents (id) ON DELETE SET NULL,
        pc_id TEXT REFERENCES documents (id) ON DELETE SET NULL,
        instructions_id TEXT REFERENCES documents (id) ON DELETE SET NULL,
        opening_id TEXT REFERENCES documents (id) ON DELETE SET NULL
      )
    `;
    yield* sql`
      CREATE TABLE agent_context (
        chat_id TEXT NOT NULL REFERENCES chats (id) ON DELETE CASCADE,
        context TEXT NOT NULL,
        PRIMARY KEY (chat_id, context)
      )
    `;
  }),
  "0002_usage_outcome": Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient;
    yield* sql`ALTER TABLE usage ADD COLUMN outcome TEXT`;
  }),
  "0003_usage_failure_reason": Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient;
    yield* sql`ALTER TABLE usage ADD COLUMN failure_reason TEXT`;
  }),
  "0004_step_progress": Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient;
    yield* sql`
      UPDATE messages SET steps = (
        SELECT json_group_array(IIF(
          json_type(value, '$.failed') IS NULL,
          json(value),
          json(json_remove(
            json_set(
              value,
              '$.callId', '',
              '$.status', IIF(json_extract(value, '$.failed'), 'failed', 'done'),
              '$.startedAt', 0,
              '$.tookMs', json('null'),
              '$.added', 0,
              '$.removed', 0
            ),
            '$.failed'
          ))
        ))
        FROM json_each(messages.steps)
      )
      WHERE steps <> '[]'
    `;
  }),
  "0005_assets": Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient;
    yield* sql`
      CREATE TABLE assets (
        id TEXT PRIMARY KEY,
        mime TEXT NOT NULL,
        created_at INTEGER NOT NULL
      )
    `;
    yield* sql`
      CREATE TABLE asset_references (
        owner_id TEXT NOT NULL,
        asset_id TEXT NOT NULL REFERENCES assets (id),
        PRIMARY KEY (owner_id, asset_id)
      )
    `;
    yield* sql`CREATE INDEX asset_references_asset_id ON asset_references (asset_id)`;
  }),
  "0006_document_folders": Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient;
    yield* sql`ALTER TABLE documents ADD COLUMN folder TEXT`;
  }),
  "0007_asset_dimensions": Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient;
    yield* sql`ALTER TABLE assets ADD COLUMN width INTEGER NOT NULL DEFAULT 0`;
    yield* sql`ALTER TABLE assets ADD COLUMN height INTEGER NOT NULL DEFAULT 0`;
  }),
  "0008_thought_steps": Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient;
    yield* sql`
      UPDATE messages SET steps = '['
        || json_object('_tag', 'Thought', 'text', thinking, 'startedAt', 0, 'tookMs', json('null'))
        || IIF(steps = '[]', '', ',' || substr(steps, 2, length(steps) - 2))
        || ']'
      WHERE thinking <> ''
    `;
    yield* sql`ALTER TABLE messages DROP COLUMN thinking`;
  }),
  "0009_asset_names": Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient;
    yield* sql`ALTER TABLE assets ADD COLUMN name TEXT NOT NULL DEFAULT ''`;
  }),
  "0010_campaign_covers": Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient;
    yield* sql`
      CREATE TABLE campaign_covers (
        chat_id TEXT PRIMARY KEY REFERENCES chats (id) ON DELETE CASCADE,
        asset_id TEXT NOT NULL REFERENCES assets (id) ON DELETE CASCADE
      )
    `;
  }),
  "0011_compactions": Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient;
    yield* sql`
      CREATE TABLE compactions (
        through_id TEXT PRIMARY KEY REFERENCES messages (id) ON DELETE CASCADE,
        summary TEXT NOT NULL,
        created_at INTEGER NOT NULL
      )
    `;
  }),
  "0012_compaction_details": Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient;
    yield* sql`DROP TABLE compactions`;
    yield* sql`
      CREATE TABLE compactions (
        through_id TEXT PRIMARY KEY REFERENCES messages (id) ON DELETE CASCADE,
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
  }),
  "0013_usage_kinds": Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient;
    yield* sql`ALTER TABLE usage ADD COLUMN kind TEXT NOT NULL DEFAULT 'reply'`;
  }),
  "0014_narrators": Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient;
    yield* sql`
      CREATE TABLE narrators (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        instructions TEXT NOT NULL
      )
    `;
    yield* sql`
      INSERT INTO narrators (id, name, instructions)
      SELECT id, name, text FROM documents
      WHERE id IN (
        SELECT instructions_id FROM campaign_setups
        UNION SELECT document_id FROM campaign_documents WHERE role = 'instructions'
      )
    `;
    yield* sql`
      INSERT OR IGNORE INTO narrators (id, name, instructions)
      SELECT document_id, name, text FROM campaign_documents WHERE role = 'instructions'
    `;
    yield* sql`UPDATE narrators SET name = 'Narrator' WHERE trim(name) = ''`;
    yield* sql`
      CREATE TABLE campaign_narrators (
        chat_id TEXT PRIMARY KEY REFERENCES chats (id) ON DELETE CASCADE,
        narrator_id TEXT NOT NULL REFERENCES narrators (id) ON DELETE CASCADE
      )
    `;
    yield* sql`
      INSERT INTO campaign_narrators (chat_id, narrator_id)
      SELECT chat_id, document_id FROM campaign_documents WHERE role = 'instructions'
    `;
    yield* sql`DELETE FROM campaign_documents WHERE role = 'instructions'`;
    yield* sql`
      CREATE TABLE new_campaign_setups (
        id INTEGER PRIMARY KEY,
        world_id TEXT REFERENCES documents (id) ON DELETE SET NULL,
        pc_id TEXT REFERENCES documents (id) ON DELETE SET NULL,
        narrator_id TEXT REFERENCES narrators (id) ON DELETE SET NULL,
        opening_id TEXT REFERENCES documents (id) ON DELETE SET NULL
      )
    `;
    yield* sql`
      INSERT INTO new_campaign_setups (id, world_id, pc_id, narrator_id, opening_id)
      SELECT id, world_id, pc_id, instructions_id, opening_id FROM campaign_setups
    `;
    yield* sql`DROP TABLE campaign_setups`;
    yield* sql`ALTER TABLE new_campaign_setups RENAME TO campaign_setups`;
  }),
  "0015_message_search": Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient;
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
    yield* sql`INSERT INTO message_search (message_search) VALUES ('rebuild')`;
  }),
  "0016_reply_timing": Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient;
    yield* sql`ALTER TABLE messages ADD COLUMN ended_at INTEGER`;
    yield* sql`ALTER TABLE messages ADD COLUMN waited_ms INTEGER NOT NULL DEFAULT 0`;
  }),
  "0017_drop_asset_references": Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient;
    yield* sql`DROP TABLE asset_references`;
  }),
  "0018_narrator_documents": Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient;
    const now = Date.now();
    yield* sql`
      UPDATE documents SET name = narrators.name, text = narrators.instructions, updated_at = ${now}
      FROM narrators
      WHERE narrators.id = documents.id
        AND (documents.name <> narrators.name OR documents.text <> narrators.instructions)
    `;
    yield* sql`
      INSERT INTO documents (id, name, text, updated_at)
      SELECT id, name, instructions, ${now} FROM narrators
      WHERE id NOT IN (SELECT id FROM documents)
    `;
    yield* sql`
      CREATE TABLE new_campaign_narrators (
        chat_id TEXT PRIMARY KEY REFERENCES chats (id) ON DELETE CASCADE,
        narrator_id TEXT NOT NULL REFERENCES documents (id) ON DELETE CASCADE
      )
    `;
    yield* sql`INSERT INTO new_campaign_narrators SELECT chat_id, narrator_id FROM campaign_narrators`;
    yield* sql`DROP TABLE campaign_narrators`;
    yield* sql`ALTER TABLE new_campaign_narrators RENAME TO campaign_narrators`;
    yield* sql`
      CREATE TABLE new_campaign_setups (
        id INTEGER PRIMARY KEY,
        world_id TEXT REFERENCES documents (id) ON DELETE SET NULL,
        pc_id TEXT REFERENCES documents (id) ON DELETE SET NULL,
        narrator_id TEXT REFERENCES documents (id) ON DELETE SET NULL,
        opening_id TEXT REFERENCES documents (id) ON DELETE SET NULL
      )
    `;
    yield* sql`
      INSERT INTO new_campaign_setups (id, world_id, pc_id, narrator_id, opening_id)
      SELECT id, world_id, pc_id, narrator_id, opening_id FROM campaign_setups
    `;
    yield* sql`DROP TABLE campaign_setups`;
    yield* sql`ALTER TABLE new_campaign_setups RENAME TO campaign_setups`;
    yield* sql`DROP TABLE narrators`;
  }),
  "0019_usage_outcomes": Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient;
    yield* sql`UPDATE usage SET outcome = 'complete' WHERE outcome IS NULL`;
  }),
  "0020_knowledge_and_attachments": Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient;
    yield* sql`ALTER TABLE campaign_documents RENAME TO campaign_knowledge`;
    yield* sql`ALTER TABLE agent_context RENAME TO agent_attachments`;
    yield* sql`ALTER TABLE agent_attachments RENAME COLUMN context TO attachment`;
    yield* sql`
      UPDATE agent_attachments SET attachment = json_set(attachment, '$._tag', 'KnowledgeDocument')
      WHERE json_extract(attachment, '$._tag') = 'CampaignDocument'
    `;
  }),
  "0021_knowledge_snapshots": Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient;
    yield* sql`
      CREATE TABLE message_knowledge (
        chat_id TEXT NOT NULL REFERENCES chats (id) ON DELETE CASCADE,
        message_id TEXT REFERENCES messages (id) ON DELETE CASCADE,
        position INTEGER NOT NULL,
        document_id TEXT NOT NULL,
        role TEXT,
        name TEXT NOT NULL,
        text TEXT NOT NULL
      )
    `;
    yield* sql`CREATE INDEX message_knowledge_message_id ON message_knowledge (message_id)`;
    yield* sql`CREATE INDEX message_knowledge_chat_id ON message_knowledge (chat_id)`;
    yield* sql`
      INSERT INTO message_knowledge (chat_id, message_id, position, document_id, role, name, text)
      SELECT chat_id, NULL, position, document_id, NULLIF(role, 'linked'), name, text
      FROM campaign_knowledge
    `;
    yield* sql`DROP TABLE campaign_knowledge`;
    yield* sql`
      UPDATE OR IGNORE agent_attachments
      SET attachment = json_object('_tag', 'Document', 'id', json_extract(attachment, '$.id'))
      WHERE json_extract(attachment, '$._tag') = 'KnowledgeDocument'
    `;
    yield* sql`
      DELETE FROM agent_attachments WHERE json_extract(attachment, '$._tag') = 'KnowledgeDocument'
    `;
    yield* sql`
      UPDATE messages SET steps = (
        SELECT json_group_array(json(json_remove(value, '$.campaignId')))
        FROM json_each(messages.steps)
      )
      WHERE steps LIKE '%"campaignId"%'
    `;
  }),
  "0022_assistant": Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient;
    yield* sql`ALTER TABLE agent_attachments RENAME TO assistant_attachments`;
    yield* sql`UPDATE chats SET kind = 'assistant' WHERE kind = 'agent'`;
  }),
  "0023_message_images": Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient;
    yield* sql`ALTER TABLE messages ADD COLUMN image_ids TEXT NOT NULL DEFAULT '[]'`;
  }),
  "0024_draft_images": Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient;
    yield* sql`ALTER TABLE drafts ADD COLUMN image_ids TEXT NOT NULL DEFAULT '[]'`;
  }),
  "0025_reused_knowledge": Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient;
    yield* sql`ALTER TABLE message_knowledge ADD COLUMN reused INTEGER NOT NULL DEFAULT 0`;
  }),
  "0026_compaction_runs": Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient;
    yield* sql`ALTER TABLE compactions ADD COLUMN run_id TEXT`;
  }),
  "0027_included_codex_usage": Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient;
    yield* sql`UPDATE usage SET cost = 0 WHERE provider = 'codex' AND cost IS NULL`;
  }),
  "0028_input_characters": Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient;
    yield* sql`ALTER TABLE usage ADD COLUMN input_characters INTEGER`;
    yield* sql`CREATE INDEX usage_model ON usage (provider, model)`;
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
