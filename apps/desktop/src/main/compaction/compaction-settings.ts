import { Context, Effect, Layer, Schema, Semaphore, Stream, SubscriptionRef } from "effect";
import { CompactionSettings, defaultCompactionSettings } from "#bridge/compaction.ts";
import { logFailure } from "#main/log.ts";
import { readDataFile, writeDataFile } from "#main/storage/data-file.ts";

const settingsFile = "compaction.json";
const SavedSettings = Schema.fromJsonString(Schema.Record(Schema.String, Schema.Unknown));

const restoreSettings = Effect.gen(function* () {
  const file = yield* readDataFile(settingsFile);
  if (!file) return defaultCompactionSettings;
  const saved = yield* Schema.decodeUnknownEffect(SavedSettings)(file.toString());
  return yield* Schema.decodeUnknownEffect(CompactionSettings)({
    ...defaultCompactionSettings,
    ...saved,
  });
}).pipe(
  Effect.catch((error) =>
    Effect.as(
      logFailure("Couldn't restore the compaction settings", error),
      defaultCompactionSettings,
    ),
  ),
);

export class CompactionSettingsStore extends Context.Service<
  CompactionSettingsStore,
  {
    readonly get: Effect.Effect<CompactionSettings>;
    readonly changes: Stream.Stream<CompactionSettings>;
    readonly set: (settings: CompactionSettings) => Effect.Effect<void>;
  }
>()("@jaquelene/desktop/CompactionSettingsStore") {
  static readonly layer = Layer.effect(CompactionSettingsStore)(
    Effect.gen(function* () {
      const settings = yield* SubscriptionRef.make(yield* restoreSettings);
      const saving = yield* Semaphore.make(1);

      return CompactionSettingsStore.of({
        get: SubscriptionRef.get(settings),
        changes: SubscriptionRef.changes(settings),
        set: (newSettings) =>
          SubscriptionRef.set(settings, newSettings).pipe(
            Effect.andThen(
              writeDataFile(settingsFile, JSON.stringify(newSettings)).pipe(
                Semaphore.withPermit(saving),
              ),
            ),
            Effect.catch(({ cause }) => logFailure("Couldn't save the compaction settings", cause)),
            Effect.uninterruptible,
          ),
      });
    }),
  );
}
