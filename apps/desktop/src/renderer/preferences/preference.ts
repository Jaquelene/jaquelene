import { Option, Schema } from "effect";
import { useState } from "react";
import { createStore, type Store, useStore } from "#renderer/store.ts";

export function createPreference<Value>(
  key: string,
  schema: Schema.Codec<Value>,
  defaultValue: Value,
): Store<Value> {
  const decode = Schema.decodeUnknownOption(Schema.fromJsonString(schema));
  const stored = decode(localStorage.getItem(key));
  const store = createStore(Option.getOrElse(stored, () => defaultValue));

  return {
    ...store,
    set(value) {
      localStorage.setItem(key, JSON.stringify(value));
      store.set(value);
    },
  };
}

export function usePreference<Value>(preference: Store<Value>) {
  return [useStore(preference), preference.set] as const;
}

export function useLocalPreference<Value>(preference: Store<Value>) {
  const [value, setValue] = useState(preference.get);

  function set(next: Value) {
    setValue(next);
    preference.set(next);
  }

  return [value, set] as const;
}
