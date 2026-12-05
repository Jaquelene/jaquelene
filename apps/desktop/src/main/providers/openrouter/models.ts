import { listModels, type OpenRouterModel } from "@jaquelene/openrouter/models";
import { Effect, FiberHandle, Schedule, Schema, Stream, SubscriptionRef } from "effect";
import { HttpClient } from "effect/http";
import { type OpenRouterConnection, openRouterZeroDataRetention } from "#bridge/openrouter.ts";
import { Model, type ModelsState } from "#bridge/providers.ts";
import { logFailure } from "#main/log.ts";
import { OpenRouter } from "#main/providers/openrouter/openrouter.ts";
import { Settings } from "#main/settings/settings.ts";
import { readDataFile, removeDataFile, writeDataFile } from "#main/storage/data-file.ts";

const modelsFile = "openrouter-models.json";
const retryInterval = "10 seconds";
const disconnected = {
  _tag: "ActionNeeded",
  message: "Connect OpenRouter to use its models",
} as const;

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

function toModel({
  promptPricePerMillion,
  completionPricePerMillion,
  ...model
}: OpenRouterModel): Model {
  return {
    ...model,
    pricing: {
      _tag: "Metered",
      inputPerMillion: promptPricePerMillion,
      outputPerMillion: completionPricePerMillion,
    },
  };
}

export const makeOpenRouterModels = Effect.gen(function* () {
  const http = yield* HttpClient.HttpClient;
  const openRouter = yield* OpenRouter;
  const settings = yield* Settings;
  const updating = yield* FiberHandle.make();
  const state = yield* SubscriptionRef.make<ModelsState | null>(null);
  let saved = yield* readSavedModels;
  let keyLabel: string | undefined;

  const setSaved = (models: SavedModels | null) =>
    Effect.suspend(() => {
      saved = models;
      return models
        ? writeDataFile(modelsFile, JSON.stringify(models))
        : removeDataFile(modelsFile);
    }).pipe(
      Effect.catch(({ cause }) => logFailure("Couldn't update the saved models", cause)),
      Effect.uninterruptible,
    );

  const load = Effect.gen(function* () {
    const account = yield* openRouter.account;
    if (!account) return disconnected;
    const models = (yield* listModels(account)).map(toModel);
    yield* setSaved({ zeroDataRetention: account.zeroDataRetention, models });
    return { _tag: "Ready", models } as const;
  }).pipe(
    Effect.provideService(HttpClient.HttpClient, http),
    Effect.tapError((error) => Effect.logError("Models could not be loaded", error._tag)),
    Effect.orElseSucceed(() => ({ _tag: "Failed" }) as const),
  );

  const update = Effect.fnUntraced(function* ([connection, zeroDataRetention]: readonly [
    OpenRouterConnection,
    boolean,
  ]) {
    if (connection._tag === "Disconnected") {
      yield* SubscriptionRef.set(state, disconnected);
      return yield* setSaved(null);
    }
    if (connection._tag === "Failed" && connection.problem !== "CheckFailed") {
      yield* SubscriptionRef.set(state, { _tag: "Failed" });
      return yield* setSaved(null);
    }
    if (connection._tag === "Connected") {
      if (keyLabel !== undefined && keyLabel !== connection.keyLabel) yield* setSaved(null);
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

  const keepUpdated = Stream.zipLatest(
    openRouter.changes,
    settings.watch(openRouterZeroDataRetention),
  ).pipe(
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
