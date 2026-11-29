import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { app } from "electron";
import { tryStorage } from "#main/storage/storage-error.ts";

export function dataPath(name: string) {
  return path.join(app.getPath("userData"), name);
}

function temporaryName(name: string) {
  return `${name}.tmp`;
}

function isMissing(error: unknown) {
  return error instanceof Error && "code" in error && error.code === "ENOENT";
}

export function nullIfMissing<A>(operation: Promise<A>) {
  return operation.catch((error: unknown) => {
    if (isMissing(error)) return null;
    throw error;
  });
}

export function readDataFile(name: string) {
  return tryStorage(() => nullIfMissing(readFile(dataPath(name))));
}

export function writeDataFile(name: string, data: string | Buffer) {
  return tryStorage(async () => {
    const file = dataPath(name);
    const temporaryFile = dataPath(temporaryName(name));
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(temporaryFile, data, { mode: 0o600, flush: true });
    await rename(temporaryFile, file);
  });
}

export function removeDataFile(name: string) {
  return tryStorage(async () => {
    await rm(dataPath(temporaryName(name)), { force: true });
    await rm(dataPath(name), { force: true });
  });
}
