import {
  globalLayer,
  resolve,
  scopeLayer,
  type Setting,
  type SettingValues,
} from "@jaquelene/settings";
import {
  Context,
  Effect,
  Layer,
  Option,
  PubSub,
  Schema,
  Semaphore,
  Stream,
  SubscriptionRef,
} from "effect";
import { SqlClient } from "effect/sql";
import { allSettings, campaignOverrides, SettingRejected } from "#bridge/settings.ts";
import { decodeRows } from "#main/storage/decode-rows.ts";
import { runQuery } from "#main/storage/run-query.ts";

export type ReadSetting = <Value>(setting: Setting<Value>) => Value;

const SavedSetting = Schema.Struct({ key: Schema.String, value: Schema.String });
const parseValue = Schema.decodeUnknownOption(Schema.fromJsonString(Schema.Json));

function toValues(
  rows: ReadonlyArray<typeof SavedSetting.Type>,
  accepts: (key: string) => boolean,
): SettingValues {
  return Object.fromEntries(
    rows.flatMap(({ key, value }) => {
      const parsed = accepts(key) ? parseValue(value) : Option.none();
      return Option.isSome(parsed) ? [[key, parsed.value]] : [];
    }),
  );
}

function resolveGlobal<Value>(setting: Setting<Value>, saved: SettingValues) {
  return resolve(setting, [globalLayer(saved)]).value;
}

export class Settings extends Context.Service<
  Settings,
  {
    readonly values: Stream.Stream<SettingValues>;
    readonly campaignValues: (chatId: string) => Stream.Stream<SettingValues>;
    readonly overridingCampaigns: Stream.Stream<Readonly<Record<string, ReadonlyArray<string>>>>;
    readonly read: (chatId?: string) => Effect.Effect<ReadSetting>;
    readonly get: <Value>(setting: Setting<Value>, chatId?: string) => Effect.Effect<Value>;
    readonly watch: <Value>(setting: Setting<Value>) => Stream.Stream<Value>;
    readonly set: (key: string, value: Schema.Json) => Effect.Effect<void, SettingRejected>;
    readonly setForCampaign: (
      chatId: string,
      key: string,
      value: Schema.Json,
    ) => Effect.Effect<void, SettingRejected>;
    readonly clearForCampaign: (chatId: string, key: string) => Effect.Effect<void>;
  }
>()("@jaquelene/desktop/Settings") {
  static readonly layer = Layer.effect(Settings)(
    Effect.gen(function* () {
      const sql = yield* SqlClient.SqlClient;
      const known = new Map(allSettings.map((setting) => [setting.key, setting]));
      if (known.size !== allSettings.length) {
        return yield* Effect.die(new Error("Two settings share a key."));
      }

      const values = yield* SubscriptionRef.make(
        toValues(
          yield* sql`SELECT key, value FROM settings`.pipe(decodeRows(SavedSetting), runQuery),
          (key) => known.has(key),
        ),
      );
      const changedCampaigns = yield* PubSub.unbounded<string>();
      const writing = yield* Semaphore.make(1);

      const overridesOf = (chatId: string) =>
        sql`SELECT key, value FROM campaign_settings WHERE chat_id = ${chatId}`.pipe(
          decodeRows(SavedSetting),
          runQuery,
          Effect.map((rows) => toValues(rows, campaignOverrides.accepts)),
        );

      const findOverridingCampaigns = sql`SELECT chat_id, key FROM campaign_settings`.pipe(
        decodeRows(Schema.Struct({ chatId: Schema.String, key: Schema.String })),
        runQuery,
        Effect.map((rows) => {
          const byKey: Record<string, Array<string>> = {};
          for (const { chatId, key } of rows) (byKey[key] ??= []).push(chatId);
          return byKey;
        }),
      );

      const isCampaign = (chatId: string) =>
        sql`SELECT chat_id FROM campaigns WHERE chat_id = ${chatId}`.pipe(
          runQuery,
          Effect.map((rows) => rows.length > 0),
        );

      const normalize = (key: string, value: Schema.Json) =>
        Option.flatMap(Option.fromNullishOr(known.get(key)), (setting) => setting.normalize(value));

      const read = Effect.fnUntraced(function* (chatId?: string) {
        const saved = yield* SubscriptionRef.get(values);
        const overrides = chatId === undefined ? {} : yield* overridesOf(chatId);
        const layers = [scopeLayer(campaignOverrides, overrides), globalLayer(saved)];
        return <Value>(setting: Setting<Value>) => resolve(setting, layers).value;
      });

      return Settings.of({
        values: SubscriptionRef.changes(values),
        campaignValues: (chatId) =>
          Stream.unwrap(
            Effect.gen(function* () {
              const changes = yield* PubSub.subscribe(changedCampaigns);
              return Stream.concat(
                Stream.fromEffect(overridesOf(chatId)),
                Stream.fromSubscription(changes).pipe(
                  Stream.filter((changed) => changed === chatId),
                  Stream.mapEffect(() => overridesOf(chatId)),
                ),
              );
            }),
          ),
        overridingCampaigns: Stream.unwrap(
          Effect.gen(function* () {
            const changes = yield* PubSub.subscribe(changedCampaigns);
            return Stream.concat(
              Stream.fromEffect(findOverridingCampaigns),
              Stream.fromSubscription(changes).pipe(
                Stream.mapEffect(() => findOverridingCampaigns),
              ),
            );
          }),
        ),
        read,
        get: (setting, chatId) => Effect.map(read(chatId), (readSetting) => readSetting(setting)),
        watch: (setting) =>
          SubscriptionRef.changes(values).pipe(
            Stream.changesWith((before, after) => before[setting.key] === after[setting.key]),
            Stream.map((saved) => resolveGlobal(setting, saved)),
          ),
        set: (key, value) =>
          Effect.gen(function* () {
            const normalized = normalize(key, value);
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
        setForCampaign: (chatId, key, value) =>
          Effect.gen(function* () {
            const normalized = campaignOverrides.accepts(key)
              ? normalize(key, value)
              : Option.none();
            if (Option.isNone(normalized) || !(yield* isCampaign(chatId))) {
              return yield* new SettingRejected({ key });
            }
            const text = JSON.stringify(normalized.value);
            yield* runQuery(sql`
              INSERT INTO campaign_settings (chat_id, key, value) VALUES (${chatId}, ${key}, ${text})
              ON CONFLICT (chat_id, key) DO UPDATE SET value = excluded.value
            `);
            yield* PubSub.publish(changedCampaigns, chatId);
          }).pipe(Effect.uninterruptible, Semaphore.withPermit(writing)),
        clearForCampaign: (chatId, key) =>
          runQuery(
            sql`DELETE FROM campaign_settings WHERE chat_id = ${chatId} AND key = ${key}`,
          ).pipe(
            Effect.andThen(PubSub.publish(changedCampaigns, chatId)),
            Effect.uninterruptible,
            Semaphore.withPermit(writing),
          ),
      });
    }),
  );
}
