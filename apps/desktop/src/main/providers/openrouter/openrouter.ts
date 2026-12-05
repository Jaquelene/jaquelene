import type { Account } from "@jaquelene/openrouter/account";
import { checkKey } from "@jaquelene/openrouter/key";
import {
  Context,
  Effect,
  FiberHandle,
  Layer,
  type Redacted,
  Semaphore,
  Stream,
  SubscriptionRef,
} from "effect";
import { HttpClient } from "effect/http";
import {
  type OpenRouterConnection,
  OpenRouterError,
  openRouterZeroDataRetention,
} from "#bridge/openrouter.ts";
import { Settings } from "#main/settings/settings.ts";
import { readDataFile, removeDataFile, writeDataFile } from "#main/storage/data-file.ts";
import { decrypt, encrypt } from "#main/storage/encryption.ts";
import type { StorageError } from "#main/storage/storage-error.ts";

const keyFile = "openrouter.key";

const reportStorageError = <A>(effect: Effect.Effect<A, StorageError>) =>
  effect.pipe(
    Effect.tapError((error) => Effect.logError("OpenRouter data could not be accessed", error)),
    Effect.mapError(() => new OpenRouterError({ problem: "StorageFailed" })),
  );

const readKey = readDataFile(keyFile).pipe(
  Effect.flatMap((file) => (file ? decrypt(file) : Effect.succeed(null))),
  reportStorageError,
);

export class OpenRouter extends Context.Service<
  OpenRouter,
  {
    readonly changes: Stream.Stream<OpenRouterConnection>;
    readonly account: Effect.Effect<Account | null, OpenRouterError>;
    readonly check: Effect.Effect<void>;
    readonly connect: (key: Redacted.Redacted) => Effect.Effect<void, OpenRouterError>;
    readonly disconnect: Effect.Effect<void>;
  }
>()("@jaquelene/desktop/OpenRouter") {
  static readonly layer = Layer.effect(OpenRouter)(
    Effect.gen(function* () {
      const http = yield* HttpClient.HttpClient;
      const lock = yield* Semaphore.make(1);
      const checking = yield* FiberHandle.make();
      const settings = yield* Settings;
      const state = yield* SubscriptionRef.make<OpenRouterConnection>({ _tag: "Checking" });

      const setConnection = (connection: OpenRouterConnection) =>
        SubscriptionRef.set(state, connection);

      const verify = (key: Redacted.Redacted) =>
        checkKey(key).pipe(
          Effect.provideService(HttpClient.HttpClient, http),
          Effect.map(({ label }): OpenRouterConnection => ({ _tag: "Connected", keyLabel: label })),
          Effect.mapError(({ reason }) => new OpenRouterError({ problem: reason })),
        );

      const checkSavedKey = readKey.pipe(
        Effect.flatMap((key) =>
          key ? verify(key) : Effect.succeed<OpenRouterConnection>({ _tag: "Disconnected" }),
        ),
        Effect.catch(({ problem }) =>
          Effect.succeed<OpenRouterConnection>({ _tag: "Failed", problem }),
        ),
        Effect.flatMap(setConnection),
      );

      const replaceConnection = (connection: OpenRouterConnection) =>
        Effect.andThen(FiberHandle.clear(checking), setConnection(connection));

      const commit = (save: Effect.Effect<void, StorageError>, updateState: Effect.Effect<void>) =>
        save.pipe(reportStorageError, Effect.andThen(updateState), Effect.uninterruptible);

      return OpenRouter.of({
        changes: Stream.unwrap(
          FiberHandle.run(checking, checkSavedKey, { onlyIfMissing: true }).pipe(
            Effect.as(SubscriptionRef.changes(state)),
          ),
        ),
        account: Effect.gen(function* () {
          const key = yield* readKey;
          const zeroDataRetention = yield* settings.get(openRouterZeroDataRetention);
          return key && { key, zeroDataRetention };
        }),
        check: FiberHandle.run(
          checking,
          Effect.andThen(setConnection({ _tag: "Checking" }), checkSavedKey),
        ).pipe(Effect.asVoid),
        connect: Effect.fnUntraced(function* (key) {
          const connection = yield* verify(key);
          const encryptedKey = yield* reportStorageError(encrypt(key));
          yield* commit(writeDataFile(keyFile, encryptedKey), replaceConnection(connection));
        }, Semaphore.withPermit(lock)),
        disconnect: commit(
          removeDataFile(keyFile),
          replaceConnection({ _tag: "Disconnected" }),
        ).pipe(
          Effect.catch(({ problem }) => replaceConnection({ _tag: "Failed", problem })),
          Semaphore.withPermit(lock),
        ),
      });
    }),
  );
}
