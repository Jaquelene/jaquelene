import { Effect, Schema } from "effect";
import type { SqlClient } from "effect/sql";
import type { Provenance } from "#bridge/assets.ts";
import { ChatKind } from "#bridge/chats.ts";
import type { ProviderId } from "#bridge/providers.ts";
import { decodeRows } from "#main/storage/decode-rows.ts";

export interface NewProvenance {
  readonly prompt: string;
  readonly provider: ProviderId;
  readonly model: string;
  readonly referenceIds: ReadonlyArray<string>;
  readonly chatId: string | null;
}

const decodeProvenance = decodeRows(
  Schema.Struct({
    prompt: Schema.NullOr(Schema.String),
    provider: Schema.NullOr(Schema.String),
    model: Schema.NullOr(Schema.String),
    referenceIds: Schema.fromJsonString(Schema.Array(Schema.String)),
    chatId: Schema.NullOr(Schema.String),
    chatKind: Schema.NullOr(ChatKind),
    chatTitle: Schema.NullOr(Schema.String),
  }),
);

export function saveProvenance(
  sql: SqlClient.SqlClient,
  assetId: string,
  { referenceIds, ...provenance }: NewProvenance,
) {
  return sql`
    INSERT INTO asset_provenance ${sql.insert({ assetId, ...provenance, referenceIds: JSON.stringify(referenceIds) })}
    ON CONFLICT (asset_id) DO NOTHING
  `;
}

export function findProvenance(sql: SqlClient.SqlClient, assetId: string) {
  return sql`
      SELECT prompt, provider, model, reference_ids, chats.id AS chat_id,
        chats.kind AS chat_kind, chats.title AS chat_title
      FROM asset_provenance
      LEFT JOIN chats ON chats.id = asset_provenance.chat_id
      WHERE asset_id = ${assetId}
    `.pipe(
    decodeProvenance,
    Effect.map(([found]): Provenance | null => {
      if (!found) return null;
      const { chatId, chatKind, chatTitle, ...rest } = found;
      const chat =
        chatId !== null && chatKind !== null && chatTitle !== null
          ? { id: chatId, kind: chatKind, title: chatTitle }
          : null;
      return { ...rest, chat };
    }),
  );
}
