import { Option, Schema } from "effect";

export type Source<Scope extends string> = "default" | "global" | Scope;

export type LayerSource<Scope extends string> = Exclude<Source<Scope>, "default">;

interface SettingSpec<Value, Scope extends string> {
  readonly key: string;
  readonly schema: Schema.Codec<Value, Schema.Json>;
  readonly default: Value;
  readonly overridablePer?: Scope;
}

export interface Setting<Value, Scope extends string = never> {
  readonly key: string;
  readonly default: Value;
  readonly overridablePer: Scope | null;
  readonly decode: (encoded: unknown) => Option.Option<Value>;
  readonly encode: (value: Value) => Schema.Json;
}

export interface Layer<Scope extends string> {
  readonly source: LayerSource<Scope>;
  readonly values: ReadonlyMap<string, Schema.Json>;
}

export interface Resolved<Value, Scope extends string> {
  readonly value: Value;
  readonly source: Source<Scope>;
}

export function defineSetting<Value, Scope extends string = never>({
  key,
  schema,
  default: defaultValue,
  overridablePer,
}: SettingSpec<Value, Scope>): Setting<Value, Scope> {
  return {
    key,
    default: defaultValue,
    overridablePer: overridablePer ?? null,
    decode: Schema.decodeUnknownOption(schema),
    encode: Schema.encodeSync(schema),
  };
}

export function canHold<Scope extends string>(
  { overridablePer }: Pick<Setting<unknown, Scope>, "overridablePer">,
  source: LayerSource<Scope>,
) {
  return source === "global" || source === overridablePer;
}

export function resolve<Value, Scope extends string>(
  setting: Setting<Value, Scope>,
  layers: ReadonlyArray<Layer<Scope>>,
): Resolved<Value, Scope> {
  for (const { source, values } of layers) {
    if (!canHold(setting, source)) continue;
    const encoded = values.get(setting.key);
    if (encoded === undefined) continue;
    const decoded = setting.decode(encoded);
    if (Option.isSome(decoded)) return { value: decoded.value, source };
  }
  return { value: setting.default, source: "default" };
}
