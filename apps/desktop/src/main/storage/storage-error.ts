import { Data, Effect } from "effect";

export class StorageError extends Data.TaggedError("StorageError")<{ readonly cause: unknown }> {}

export function tryStorage<A>(run: () => Promise<A>) {
  return Effect.tryPromise({ try: run, catch: (cause) => new StorageError({ cause }) });
}
