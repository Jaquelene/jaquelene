import { Effect, Redacted } from "effect";
import { safeStorage } from "electron";
import { platform } from "#main/platform.ts";
import { StorageError, tryStorage } from "#main/storage/storage-error.ts";

const requireEncryption = Effect.gen(function* () {
  const available = yield* tryStorage(() => safeStorage.isAsyncEncryptionAvailable());
  const isPlainText =
    platform === "linux" && safeStorage.getSelectedStorageBackend() === "basic_text";
  if (!available || isPlainText) {
    return yield* new StorageError({ cause: "Encryption is unavailable" });
  }
});

export const encrypt = Effect.fnUntraced(function* (secret: Redacted.Redacted) {
  yield* requireEncryption;
  return yield* tryStorage(() => safeStorage.encryptStringAsync(Redacted.value(secret)));
});

export const decrypt = Effect.fnUntraced(function* (encrypted: Buffer) {
  yield* requireEncryption;
  const { result } = yield* tryStorage(() => safeStorage.decryptStringAsync(encrypted));
  return Redacted.make(result);
});
