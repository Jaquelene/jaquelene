import { Context, Effect, Layer, Schema } from "effect";
import { SqlClient, SqlSchema } from "effect/sql";
import { AgentContext } from "#bridge/agent.ts";
import { runQuery } from "#main/storage/run-query.ts";

const ContextJson = Schema.fromJsonString(AgentContext);
const encodeContext = Schema.encodeSync(ContextJson);

export class AgentStore extends Context.Service<
  AgentStore,
  {
    readonly context: (chatId: string) => Effect.Effect<ReadonlyArray<AgentContext>>;
    readonly share: (chatId: string, context: AgentContext) => Effect.Effect<void>;
  }
>()("@jaquelene/desktop/AgentStore") {
  static readonly layer = Layer.effect(AgentStore)(
    Effect.gen(function* () {
      const sql = yield* SqlClient.SqlClient;

      const findContext = SqlSchema.findAll({
        Request: Schema.String,
        Result: Schema.Struct({ context: ContextJson }),
        execute: (chatId) => sql`
          SELECT context FROM agent_context WHERE chat_id = ${chatId} ORDER BY rowid
        `,
      });

      return AgentStore.of({
        context: (chatId) =>
          findContext(chatId).pipe(
            Effect.map((rows) => rows.map(({ context }) => context)),
            runQuery,
          ),
        share: (chatId, context) =>
          sql`
            INSERT OR IGNORE INTO agent_context (chat_id, context)
            SELECT id, ${encodeContext(context)} FROM chats WHERE id = ${chatId}
          `.pipe(Effect.asVoid, runQuery),
      });
    }),
  );
}
