import { Effect, Schema, Semaphore, Stream, SubscriptionRef } from "effect";
import { logFailure } from "#main/log.ts";
import { readDataFile, writeDataFile } from "#main/storage/data-file.ts";

const SavedFields = Schema.fromJsonString(Schema.Record(Schema.String, Schema.Unknown));

export interface SettingsFile<Settings> {
  readonly get: Effect.Effect<Settings>;
  readonly changes: Stream.Stream<Settings>;
  readonly set: (settings: Settings) => Effect.Effect<void>;
}

export const makeSettingsFile = Effect.fnUntraced(function* <Settings extends object>(
  name: string,
  schema: Schema.Codec<Settings>,
  defaults: Settings,
  noun: string,
): Effect.fn.Return<SettingsFile<Settings>> {
  const restore = Effect.gen(function* () {
    const file = yield* readDataFile(name);
    if (!file) return defaults;
    const saved = yield* Schema.decodeUnknownEffect(SavedFields)(file.toString());
    return yield* Schema.decodeUnknownEffect(schema)({ ...defaults, ...saved });
  }).pipe(
    Effect.catch((error) => Effect.as(logFailure(`Couldn't restore the ${noun}`, error), defaults)),
  );

  const settings = yield* SubscriptionRef.make(yield* restore);
  const saving = yield* Semaphore.make(1);

  return {
    get: SubscriptionRef.get(settings),
    changes: SubscriptionRef.changes(settings),
    set: (newSettings) =>
      SubscriptionRef.set(settings, newSettings).pipe(
        Effect.andThen(
          writeDataFile(name, JSON.stringify(newSettings)).pipe(Semaphore.withPermit(saving)),
        ),
        Effect.catch(({ cause }) => logFailure(`Couldn't save the ${noun}`, cause)),
        Effect.uninterruptible,
      ),
  };
});
