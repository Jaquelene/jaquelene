import { Effect, Redacted } from "effect";
import { safeStorage } from "electron";
import { readDataFile, StorageError, tryStorage, writeDataFile } from "#main/storage/data-file.ts";

const requireEncryption = Effect.gen(function* () {
  const available = yield* tryStorage(() => safeStorage.isAsyncEncryptionAvailable());
  const isPlainText =
    process.platform === "linux" && safeStorage.getSelectedStorageBackend() === "basic_text";
  if (!available || isPlainText) {
    return yield* new StorageError({ cause: "Encryption is unavailable" });
  }
});

export const writeSecretFile = Effect.fnUntraced(function* (
  name: string,
  secret: Redacted.Redacted,
) {
  yield* requireEncryption;
  const encrypted = yield* tryStorage(() => safeStorage.encryptStringAsync(Redacted.value(secret)));
  yield* writeDataFile(name, encrypted);
});

export const readSecretFile = Effect.fnUntraced(function* (name: string) {
  const encrypted = yield* readDataFile(name);
  if (!encrypted) return null;
  yield* requireEncryption;
  const { result } = yield* tryStorage(() => safeStorage.decryptStringAsync(encrypted));
  return Redacted.make(result);
});
