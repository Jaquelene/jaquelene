import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { app } from "electron";
import { tryStorage } from "#main/storage/storage-error.ts";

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
