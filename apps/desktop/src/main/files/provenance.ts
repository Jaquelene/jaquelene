import { Effect, Schema } from "effect";
import type { SqlClient } from "effect/sql";
import { ChatKind } from "#bridge/chats.ts";
import type { Provenance } from "#bridge/files.ts";
import type { ProviderId } from "#bridge/providers.ts";
import { decodeRows } from "#main/storage/decode-rows.ts";

export interface NewProvenance {
  readonly prompt: string | null;
  readonly provider: ProviderId | null;
  readonly model: string | null;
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

export function sourceColumn(sql: SqlClient.SqlClient) {
  return sql`CASE WHEN file_provenance.file_id IS NULL THEN 'added' ELSE 'generated' END AS source`;
}

export function saveProvenance(
  sql: SqlClient.SqlClient,
  fileId: string,
  { referenceIds, ...provenance }: NewProvenance,
) {
  return sql`INSERT INTO file_provenance ${sql.insert({ fileId, ...provenance, referenceIds: JSON.stringify(referenceIds) })}`;
}

export function findProvenance(sql: SqlClient.SqlClient, fileId: string) {
  return sql`
    SELECT file_provenance.prompt, file_provenance.provider, file_provenance.model,
      file_provenance.reference_ids, chats.id AS chat_id,
      chats.kind AS chat_kind, chats.title AS chat_title
    FROM file_provenance
    LEFT JOIN chats ON chats.id = file_provenance.chat_id
    WHERE file_provenance.file_id = ${fileId}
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
