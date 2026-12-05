import { createHash } from "node:crypto";
import { Context, Effect, Layer, Schema } from "effect";
import { SqlClient } from "effect/sql";
import type { ChatMessage } from "#bridge/chats.ts";
import { ProviderId } from "#bridge/providers.ts";
import { ChatProviders } from "#main/providers/chat-provider.ts";
import { decodeRows } from "#main/storage/decode-rows.ts";
import { runQuery } from "#main/storage/run-query.ts";

const SavedSession = Schema.Struct({
  session: Schema.String,
  throughId: Schema.String,
  instructionsHash: Schema.String,
});

const ChatSession = Schema.Struct({ provider: ProviderId, session: Schema.String });

export interface SessionTurn {
  readonly chatId: string;
  readonly provider: ProviderId;
  readonly replyId: string;
  readonly instructions: string;
  readonly history: ReadonlyArray<ChatMessage>;
}

export interface KeptSession {
  readonly resume: string | null;
  readonly save: (session: string) => Effect.Effect<void>;
  readonly discard: Effect.Effect<void>;
}

function hash(text: string) {
  return createHash("sha256").update(text).digest("hex");
}

export class HarnessSessions extends Context.Service<
  HarnessSessions,
  {
    readonly keep: (turn: SessionTurn) => Effect.Effect<KeptSession>;
    readonly forgetChats: (chatIds: ReadonlyArray<string>) => Effect.Effect<void>;
  }
>()("@jaquelene/desktop/HarnessSessions") {
  static readonly layer = Layer.effect(HarnessSessions)(
    Effect.gen(function* () {
      const sql = yield* SqlClient.SqlClient;
      const providers = yield* ChatProviders;
      const decodeSaved = decodeRows(SavedSession);
      const decodeChatSessions = decodeRows(ChatSession);

      const drop = (provider: ProviderId, session: string | null) =>
        session ? (providers[provider].forget?.(session) ?? Effect.void) : Effect.void;

      const forget = (chatId: string, provider: ProviderId, session: string | null) =>
        Effect.andThen(
          drop(provider, session),
          runQuery(
            sql`DELETE FROM harness_sessions WHERE chat_id = ${chatId} AND provider = ${provider}`,
          ),
        );

      const find = (chatId: string, provider: ProviderId) =>
        sql`
          SELECT session, through_id, instructions_hash FROM harness_sessions
          WHERE chat_id = ${chatId} AND provider = ${provider}
        `.pipe(
          decodeSaved,
          Effect.map(([saved]) => saved ?? null),
          runQuery,
        );

      const keep = Effect.fnUntraced(function* ({
        chatId,
        provider,
        replyId,
        instructions,
        history,
      }: SessionTurn) {
        const instructionsHash = hash(instructions);
        const saved = yield* find(chatId, provider);
        const prompt = history.findLastIndex(({ role }) => role === "user");
        const isCurrent =
          saved !== null &&
          history[prompt - 1]?.id === saved.throughId &&
          saved.instructionsHash === instructionsHash;
        if (saved && !isCurrent) yield* forget(chatId, provider, saved.session);

        let latest = isCurrent ? saved.session : null;
        const kept: KeptSession = {
          resume: latest,
          save: (session) =>
            Effect.andThen(
              Effect.sync(() => (latest = session)),
              runQuery(
                sql`INSERT OR REPLACE INTO harness_sessions ${sql.insert({
                  chatId,
                  provider,
                  session,
                  throughId: replyId,
                  instructionsHash,
                })}`,
              ),
            ),
          discard: Effect.suspend(() => forget(chatId, provider, latest)),
        };
        return kept;
      });

      const forgetChats = (chatIds: ReadonlyArray<string>) =>
        sql`
          SELECT provider, session FROM harness_sessions WHERE ${sql.in("chat_id", chatIds)}
        `.pipe(
          decodeChatSessions,
          runQuery,
          Effect.flatMap((saved) =>
            Effect.forEach(saved, ({ provider, session }) => drop(provider, session), {
              discard: true,
            }),
          ),
        );

      return HarnessSessions.of({ keep, forgetChats });
    }),
  );
}
