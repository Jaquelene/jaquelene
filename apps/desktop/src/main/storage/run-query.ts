import { Effect } from "effect";
import { waitWhileBusy } from "#main/storage/wait-while-busy.ts";

export function runQuery<A>(query: Effect.Effect<A, { readonly _tag: string }>) {
  return query.pipe(
    waitWhileBusy,
    Effect.catch(({ _tag }) => Effect.die(new Error(`Storage failed: ${_tag}`))),
  );
}
