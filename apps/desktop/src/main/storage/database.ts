import { SqliteClient, SqliteMigrator } from "@effect/sql-sqlite-node";
import { Effect, Layer } from "effect";
import { Migrator, SqlClient } from "effect/sql";
import { dataPath } from "#main/storage/data-file.ts";

const databaseName = "jaquelene.db";

export function isDatabaseFile(name: string) {
  return name === databaseName || name.startsWith(`${databaseName}-`);
}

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
});

export const layerDatabase = Layer.unwrap(
  Effect.sync(() => {
    const client = SqliteClient.layer({ filename: dataPath(databaseName) });
    return SqliteMigrator.layer({ loader: migrations }).pipe(Layer.provideMerge(client));
  }),
);
