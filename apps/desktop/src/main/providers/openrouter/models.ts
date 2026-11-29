import { listModels } from "@jaquelene/openrouter/models";
import { Effect, FiberHandle, Schedule, Schema, Stream, SubscriptionRef } from "effect";
import { HttpClient } from "effect/http";
import type { OpenRouterState } from "#bridge/openrouter.ts";
import { Model, type ModelsState } from "#bridge/providers.ts";
import { logFailure } from "#main/log.ts";
import { OpenRouter } from "#main/providers/openrouter/openrouter.ts";
import { readDataFile, removeDataFile, writeDataFile } from "#main/storage/data-file.ts";

const modelsFile = "openrouter-models.json";
const retryInterval = "10 seconds";

const SavedModels = Schema.Struct({
  zeroDataRetention: Schema.Boolean,
  models: Schema.Array(Model),
});
type SavedModels = typeof SavedModels.Type;

const readSavedModels = Effect.gen(function* () {
  const file = yield* readDataFile(modelsFile);
  if (!file) return null;
  return yield* Schema.decodeUnknownEffect(Schema.fromJsonString(SavedModels))(file.toString());
}).pipe(
  Effect.catch((error) => Effect.as(logFailure("Couldn't read the saved models", error), null)),
);

export const makeOpenRouterModels = Effect.gen(function* () {
  const http = yield* HttpClient.HttpClient;
  const openRouter = yield* OpenRouter;
  const updating = yield* FiberHandle.make();
  const state = yield* SubscriptionRef.make<ModelsState | null>(null);
  let saved = yield* readSavedModels;
  let keyLabel: string | undefined;

  const save = (models: SavedModels) =>
    Effect.suspend(() => {
      saved = models;
      return writeDataFile(modelsFile, JSON.stringify(models));
    }).pipe(
      Effect.catch(({ cause }) => logFailure("Couldn't save the models", cause)),
      Effect.uninterruptible,
    );

  const forget = Effect.suspend(() => {
    saved = null;
    return removeDataFile(modelsFile);
  }).pipe(Effect.catch(({ cause }) => logFailure("Couldn't remove the saved models", cause)));

  const load = Effect.gen(function* () {
    const account = yield* openRouter.account;
    if (!account) return { _tag: "Disconnected" } as const;
    const models = yield* listModels(account);
    yield* save({ zeroDataRetention: account.zeroDataRetention, models });
    return { _tag: "Ready", models } as const;
  }).pipe(
    Effect.provideService(HttpClient.HttpClient, http),
    Effect.tapError((error) => Effect.logError("Models could not be loaded", error._tag)),
    Effect.orElseSucceed(() => ({ _tag: "Failed" }) as const),
  );

  const update = Effect.fnUntraced(function* ({ connection, zeroDataRetention }: OpenRouterState) {
    if (connection._tag === "Disconnected") {
      yield* SubscriptionRef.set(state, { _tag: "Disconnected" });
      return yield* forget;
    }
    if (connection._tag === "Failed" && connection.problem !== "CheckFailed") {
      yield* SubscriptionRef.set(state, { _tag: "Failed" });
      return yield* forget;
    }
    if (connection._tag === "Connected") {
      if (keyLabel !== undefined && keyLabel !== connection.keyLabel) yield* forget;
      keyLabel = connection.keyLabel;
    }
    const known = saved?.zeroDataRetention === zeroDataRetention ? saved : null;
    const current: ModelsState = known
      ? { _tag: "Ready", models: known.models }
      : { _tag: "Loading" };
    yield* SubscriptionRef.set(state, current);
    if (connection._tag === "Checking") return;
    const refresh = Effect.tap(load, (loaded) =>
      known && loaded._tag === "Failed" ? Effect.void : SubscriptionRef.set(state, loaded),
    );
    yield* Effect.repeat(refresh, {
      schedule: Schedule.spaced(retryInterval),
      while: (loaded) => loaded._tag === "Failed",
    });
  });

  const keepUpdated = openRouter.changes.pipe(
    Stream.changes,
    Stream.switchMap((current) => Stream.fromEffectDrain(update(current))),
    Stream.runDrain,
  );

  return Stream.unwrap(
    FiberHandle.run(updating, keepUpdated, { onlyIfMissing: true }).pipe(
      Effect.as(SubscriptionRef.changes(state)),
    ),
  ).pipe(Stream.filter((models) => models !== null));
});
