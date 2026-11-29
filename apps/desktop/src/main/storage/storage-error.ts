import { Data, Effect } from "effect";

export class StorageError extends Data.TaggedError("StorageError")<{ readonly cause: unknown }> {}

export function tryStorage<A>(run: () => Promise<A>) {
  return Effect.tryPromise({ try: run, catch: (cause) => new StorageError({ cause }) });
}

export function nullIfMissing<A>(operation: Promise<A>) {
  return operation.catch((error: unknown) => {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") return null;
    throw error;
  });
}
