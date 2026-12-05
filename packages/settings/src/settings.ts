import { Option, Schema } from "effect";

interface SettingSpec<Value> {
  readonly key: string;
  readonly schema: Schema.Codec<Value, Schema.Json>;
  readonly default: NoInfer<Value>;
}

export interface Setting<Value> {
  readonly key: string;
  readonly default: Value;
  readonly decode: (encoded: unknown) => Option.Option<Value>;
  readonly encode: (value: Value) => Schema.Json;
  readonly normalize: (encoded: unknown) => Option.Option<Schema.Json>;
}

export type AnySetting = Pick<Setting<unknown>, "key" | "normalize">;

export type SettingValues = Readonly<Record<string, Schema.Json>>;

export interface Scope<Name extends string> {
  readonly name: Name;
  readonly settings: ReadonlyArray<AnySetting>;
  readonly accepts: (key: string) => boolean;
}

export type Source<Name extends string> = "default" | "global" | Name;

export interface Layer<Name extends string> {
  readonly source: "global" | Name;
  readonly values: SettingValues;
  readonly accepts: (key: string) => boolean;
}

export interface Resolved<Value, Name extends string> {
  readonly value: Value;
  readonly source: Source<Name>;
}

export function defineSetting<Value>({
  key,
  schema,
  default: defaultValue,
}: SettingSpec<Value>): Setting<Value> {
  const decode = Schema.decodeUnknownOption(schema);
  const encode = Schema.encodeSync(schema);
  return {
    key,
    default: defaultValue,
    decode,
    encode,
    normalize: (encoded) => Option.map(decode(encoded), encode),
  };
}

export function defineScope<Name extends string>(
  name: Name,
  settings: ReadonlyArray<AnySetting>,
): Scope<Name> {
  const keys = new Set(settings.map(({ key }) => key));
  return { name, settings, accepts: (key) => keys.has(key) };
}

export function globalLayer(values: SettingValues): Layer<never> {
  return { source: "global", values, accepts: () => true };
}

export function scopeLayer<Name extends string>(
  { name, accepts }: Scope<Name>,
  values: SettingValues,
): Layer<Name> {
  return { source: name, values, accepts };
}

export function resolve<Value, Name extends string = never>(
  setting: Setting<Value>,
  layers: ReadonlyArray<Layer<Name>>,
): Resolved<Value, Name> {
  for (const { source, values, accepts } of layers) {
    if (!accepts(setting.key) || !Object.hasOwn(values, setting.key)) continue;
    const decoded = setting.decode(values[setting.key]);
    if (Option.isSome(decoded)) return { value: decoded.value, source };
  }
  return { value: setting.default, source: "default" };
}
