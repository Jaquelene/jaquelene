import { createHash } from "node:crypto";
import { Context, Effect, Layer, Schema } from "effect";
import { SqlClient } from "effect/sql";
import { ProviderId } from "#bridge/providers.ts";
import { decodeRows } from "#main/storage/decode-rows.ts";
import { runQuery } from "#main/storage/run-query.ts";

const SavedSession = Schema.Struct({
  session: Schema.String,
  throughId: Schema.String,
  instructionsHash: Schema.String,
});
type SavedSession = typeof SavedSession.Type;

const ChatSession = Schema.Struct({ provider: ProviderId, session: Schema.String });
type ChatSession = typeof ChatSession.Type;

export function hashInstructions(instructions: string) {
  return createHash("sha256").update(instructions).digest("hex");
}

export class HarnessSessions extends Context.Service<
  HarnessSessions,
  {
    readonly find: (chatId: string, provider: ProviderId) => Effect.Effect<SavedSession | null>;
    readonly save: (
      chatId: string,
      provider: ProviderId,
      saved: SavedSession,
    ) => Effect.Effect<void>;
    readonly remove: (chatId: string, provider: ProviderId) => Effect.Effect<void>;
    readonly ofChats: (chatIds: ReadonlyArray<string>) => Effect.Effect<ReadonlyArray<ChatSession>>;
  }
>()("@jaquelene/desktop/HarnessSessions") {
  static readonly layer = Layer.effect(HarnessSessions)(
    Effect.gen(function* () {
      const sql = yield* SqlClient.SqlClient;
      const decodeSaved = decodeRows(SavedSession);
      const decodeChatSessions = decodeRows(ChatSession);

      return HarnessSessions.of({
        find: (chatId, provider) =>
          sql`
            SELECT session, through_id, instructions_hash FROM harness_sessions
            WHERE chat_id = ${chatId} AND provider = ${provider}
          `.pipe(
            decodeSaved,
            Effect.map(([saved]) => saved ?? null),
            runQuery,
          ),
        save: (chatId, provider, saved) =>
          runQuery(
            sql`INSERT OR REPLACE INTO harness_sessions ${sql.insert({ chatId, provider, ...saved })}`,
          ),
        remove: (chatId, provider) =>
          runQuery(
            sql`DELETE FROM harness_sessions WHERE chat_id = ${chatId} AND provider = ${provider}`,
          ),
        ofChats: (chatIds) =>
          sql`
            SELECT provider, session FROM harness_sessions WHERE ${sql.in("chat_id", chatIds)}
          `.pipe(decodeChatSessions, runQuery),
      });
    }),
  );
}
