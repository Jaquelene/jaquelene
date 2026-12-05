import { resolve, type Setting, type SettingValues } from "@jaquelene/settings";
import { Context, Effect, Layer, Option, Schema, Semaphore, Stream, SubscriptionRef } from "effect";
import { SqlClient } from "effect/sql";
import { allSettings, SettingRejected } from "#bridge/settings.ts";
import { decodeRows } from "#main/storage/decode-rows.ts";
import { runQuery } from "#main/storage/run-query.ts";

export type ReadSetting = <Value>(setting: Setting<Value>) => Value;

const SavedSetting = Schema.Struct({ key: Schema.String, value: Schema.String });
const parseValue = Schema.decodeUnknownOption(Schema.fromJsonString(Schema.Json));

function resolveSaved<Value>(setting: Setting<Value>, saved: SettingValues) {
  return resolve(setting, [{ source: "global", values: saved }]).value;
}

export class Settings extends Context.Service<
  Settings,
  {
    readonly values: Stream.Stream<SettingValues>;
    readonly read: Effect.Effect<ReadSetting>;
    readonly get: <Value>(setting: Setting<Value>) => Effect.Effect<Value>;
    readonly watch: <Value>(setting: Setting<Value>) => Stream.Stream<Value>;
    readonly set: (key: string, value: Schema.Json) => Effect.Effect<void, SettingRejected>;
  }
>()("@jaquelene/desktop/Settings") {
  static readonly layer = Layer.effect(Settings)(
    Effect.gen(function* () {
      const sql = yield* SqlClient.SqlClient;
      const known = new Map(allSettings.map((setting) => [setting.key, setting]));
      if (known.size !== allSettings.length) {
        return yield* Effect.die(new Error("Two settings share a key."));
      }

      const rows = yield* sql`SELECT key, value FROM settings`.pipe(
        decodeRows(SavedSetting),
        runQuery,
      );
      const values = yield* SubscriptionRef.make<SettingValues>(
        Object.fromEntries(
          rows.flatMap(({ key, value }) => {
            const parsed = known.has(key) ? parseValue(value) : Option.none();
            return Option.isSome(parsed) ? [[key, parsed.value]] : [];
          }),
        ),
      );
      const writing = yield* Semaphore.make(1);

      return Settings.of({
        values: SubscriptionRef.changes(values),
        read: Effect.map(
          SubscriptionRef.get(values),
          (saved): ReadSetting =>
            (setting) =>
              resolveSaved(setting, saved),
        ),
        get: (setting) =>
          Effect.map(SubscriptionRef.get(values), (saved) => resolveSaved(setting, saved)),
        watch: (setting) =>
          SubscriptionRef.changes(values).pipe(
            Stream.changesWith((before, after) => before[setting.key] === after[setting.key]),
            Stream.map((saved) => resolveSaved(setting, saved)),
          ),
        set: (key, value) =>
          Effect.gen(function* () {
            const normalized = Option.flatMap(Option.fromNullishOr(known.get(key)), (setting) =>
              setting.normalize(value),
            );
            if (Option.isNone(normalized)) return yield* new SettingRejected({ key });
            const text = JSON.stringify(normalized.value);
            yield* runQuery(sql`
              INSERT INTO settings (key, value) VALUES (${key}, ${text})
              ON CONFLICT (key) DO UPDATE SET value = excluded.value
            `);
            yield* SubscriptionRef.update(values, (saved) => ({
              ...saved,
              [key]: normalized.value,
            }));
          }).pipe(Effect.uninterruptible, Semaphore.withPermit(writing)),
      });
    }),
  );
}
