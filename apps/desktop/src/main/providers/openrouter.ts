import { checkKey } from "@jaquelene/openrouter/key";
import {
  Context,
  Effect,
  FiberHandle,
  Layer,
  type Redacted,
  Schema,
  Semaphore,
  Stream,
  SubscriptionRef,
} from "effect";
import { HttpClient } from "effect/http";
import {
  type OpenRouterConnection,
  OpenRouterError,
  type OpenRouterState,
} from "#bridge/openrouter.ts";
import { readDataFile, removeDataFile, writeDataFile } from "#main/storage/data-file.ts";
import { decrypt, encrypt } from "#main/storage/encryption.ts";
import type { StorageError } from "#main/storage/storage-error.ts";

const keyFile = "openrouter.key";
const settingsFile = "openrouter.json";

const Settings = Schema.fromJsonString(Schema.Struct({ zeroDataRetention: Schema.Boolean }));

const reportStorageError = <A>(effect: Effect.Effect<A, StorageError>) =>
  effect.pipe(
    Effect.tapError((error) => Effect.logError("OpenRouter data could not be accessed", error)),
    Effect.mapError(() => new OpenRouterError({ problem: "StorageFailed" })),
  );

const readKey = readDataFile(keyFile).pipe(
  Effect.flatMap((file) => (file ? decrypt(file) : Effect.succeed(null))),
  reportStorageError,
);

const readZeroDataRetention = Effect.gen(function* () {
  const file = yield* readDataFile(settingsFile);
  if (!file) return false;
  const settings = yield* Schema.decodeUnknownEffect(Settings)(file.toString());
  return settings.zeroDataRetention;
}).pipe(
  Effect.tapError((error) => Effect.logError("OpenRouter settings could not be read", error)),
  Effect.orElseSucceed(() => true),
);

export interface OpenRouterCredentials {
  readonly key: Redacted.Redacted;
  readonly zeroDataRetention: boolean;
}

export class OpenRouter extends Context.Service<
  OpenRouter,
  {
    readonly changes: Stream.Stream<OpenRouterState>;
    readonly credentials: Effect.Effect<OpenRouterCredentials | null, OpenRouterError>;
    readonly check: Effect.Effect<void>;
    readonly connect: (key: Redacted.Redacted) => Effect.Effect<void, OpenRouterError>;
    readonly disconnect: Effect.Effect<void>;
    readonly setZeroDataRetention: (enabled: boolean) => Effect.Effect<void, OpenRouterError>;
  }
>()("@jaquelene/desktop/OpenRouter") {
  static readonly layer = Layer.effect(OpenRouter)(
    Effect.gen(function* () {
      const http = yield* HttpClient.HttpClient;
      const lock = yield* Semaphore.make(1);
      const checking = yield* FiberHandle.make();
      const state = yield* SubscriptionRef.make<OpenRouterState>({
        connection: { _tag: "Checking" },
        zeroDataRetention: yield* readZeroDataRetention,
      });

      const setConnection = (connection: OpenRouterConnection) =>
        SubscriptionRef.update(state, (current) => ({ ...current, connection }));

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
        credentials: Effect.gen(function* () {
          const key = yield* readKey;
          const { zeroDataRetention } = yield* SubscriptionRef.get(state);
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
        setZeroDataRetention: (enabled) =>
          commit(
            writeDataFile(settingsFile, JSON.stringify({ zeroDataRetention: enabled })),
            SubscriptionRef.update(state, (current) => ({
              ...current,
              zeroDataRetention: enabled,
            })),
          ).pipe(Semaphore.withPermit(lock)),
      });
    }),
  );
}
