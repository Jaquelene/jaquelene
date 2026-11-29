import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { Data, Effect } from "effect";
import { app } from "electron";

export class StorageError extends Data.TaggedError("StorageError")<{ readonly cause: unknown }> {}

export function tryStorage<A>(run: () => Promise<A>) {
  return Effect.tryPromise({ try: run, catch: (cause) => new StorageError({ cause }) });
}

function resolve(name: string) {
  return path.join(app.getPath("userData"), name);
}

function isMissing(error: unknown) {
  return error instanceof Error && "code" in error && error.code === "ENOENT";
}

export function readDataFile(name: string) {
  return tryStorage(() =>
    readFile(resolve(name)).catch((error: unknown) => {
      if (isMissing(error)) return null;
      throw error;
    }),
  );
}

export function writeDataFile(name: string, data: string | Buffer) {
  return tryStorage(async () => {
    const file = resolve(name);
    const temporaryFile = `${file}.tmp`;
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(temporaryFile, data, { mode: 0o600, flush: true });
    await rename(temporaryFile, file);
  });
}

export function removeDataFile(name: string) {
  return tryStorage(() => rm(resolve(name), { force: true }));
}
