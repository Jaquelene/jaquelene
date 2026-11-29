import { Effect } from "effect";

export function dieWithoutContent<A>(effect: Effect.Effect<A, { readonly _tag: string }>) {
  return Effect.catch(effect, ({ _tag }) => Effect.die(new Error(`Storage failed: ${_tag}`)));
}
