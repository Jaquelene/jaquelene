import { SqliteClient, SqliteMigrator } from "@effect/sql-sqlite-node";
import { Effect, Layer } from "effect";
import { Migrator, SqlClient } from "effect/sql";
import { dataPath } from "#main/storage/data-file.ts";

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
    yield* sql`CREATE INDEX messages_by_chat ON messages (chat_id)`;
    yield* sql`CREATE INDEX messages_by_parent ON messages (parent_id)`;
  }),
});

export const layerDatabase = Layer.unwrap(
  Effect.sync(() => {
    const client = SqliteClient.layer({ filename: dataPath("jaquelene.db") });
    return SqliteMigrator.layer({ loader: migrations }).pipe(Layer.provideMerge(client));
  }),
);
