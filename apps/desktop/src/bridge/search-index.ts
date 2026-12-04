import { Schema } from "effect";
import { Rpc, RpcGroup } from "effect/rpc";

export const SearchKind = Schema.Literals(["document", "campaign", "assistant"]);
export type SearchKind = typeof SearchKind.Type;

export const SearchResult = Schema.Struct({
  kind: SearchKind,
  id: Schema.String,
  title: Schema.String,
  snippet: Schema.NullOr(Schema.String),
});
export type SearchResult = typeof SearchResult.Type;

export class SearchRpcs extends RpcGroup.make(
  Rpc.make("Search", {
    payload: { query: Schema.String },
    success: Schema.Array(SearchResult),
  }),
) {}
