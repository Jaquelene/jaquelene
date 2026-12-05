import {
  globalLayer,
  resolve,
  scopeLayer,
  type Setting,
  type SettingValues,
} from "@jaquelene/settings";
import { createContext, type ReactNode, use, useSyncExternalStore } from "react";
import { campaignOverrides } from "#bridge/settings.ts";
import { callBackend } from "#renderer/backend/client.ts";
import { createLiveValue } from "#renderer/backend/live-value.ts";
import { createSettingsSource, isSameJson } from "#renderer/settings/settings-source.ts";

export interface SettingHandle<Value> {
  readonly value: Value;
  readonly set: (value: Value) => void;
  readonly overridden: { readonly inherited: Value; readonly reset: () => void } | null;
}

export type SettingsReader = <Value>(setting: Setting<Value>) => SettingHandle<Value>;

export interface SettingsScope {
  readonly subscribe: (listener: () => void) => () => void;
  readonly reader: () => SettingsReader;
}

const noValues: SettingValues = {};

const saved = createSettingsSource(
  createLiveValue((backend) => backend.WatchSettings()),
  { write: (key, value) => callBackend((backend) => backend.SetSetting({ key, value })) },
);

export const loadSettings = saved.load;

function savedValues() {
  return saved.values() ?? noValues;
}

function setGlobal<Value>(setting: Setting<Value>, value: Value) {
  saved.write(setting.key, setting.encode(value));
}

export const globalSettings = {
  get: <Value,>(setting: Setting<Value>) => resolve(setting, [globalLayer(savedValues())]).value,
  set: setGlobal,
};

function readGlobal(values: SettingValues): SettingsReader {
  return (setting) => ({
    value: resolve(setting, [globalLayer(values)]).value,
    set: (value) => setGlobal(setting, value),
    overridden: null,
  });
}

function cachedReader<Inputs extends unknown[]>(
  inputs: () => Inputs,
  build: (...inputs: Inputs) => SettingsReader,
) {
  let cached: { inputs: Inputs; reader: SettingsReader } | undefined;
  return () => {
    const current = inputs();
    if (!cached || current.some((input, index) => input !== cached?.inputs[index])) {
      cached = { inputs: current, reader: build(...current) };
    }
    return cached.reader;
  };
}

export const globalScope: SettingsScope = {
  subscribe: saved.subscribe,
  reader: cachedReader((): [SettingValues] => [savedValues()], readGlobal),
};

export function createCampaignScope(chatId: string): SettingsScope {
  const overrides = createSettingsSource(
    createLiveValue((backend) => backend.WatchCampaignSettings({ chatId })),
    {
      write: (key, value) =>
        callBackend((backend) => backend.SetCampaignSetting({ chatId, key, value })),
      clear: (key) => callBackend((backend) => backend.ClearCampaignSetting({ chatId, key })),
    },
  );

  function readCampaign(global: SettingValues, campaign: SettingValues): SettingsReader {
    const readGlobalValue = readGlobal(global);
    return (setting) => {
      if (!campaignOverrides.accepts(setting.key)) return readGlobalValue(setting);
      const inherited = resolve(setting, [globalLayer(global)]).value;
      const layers = [scopeLayer(campaignOverrides, campaign), globalLayer(global)];
      const { value, source } = resolve(setting, layers);
      const reset = () => overrides.clear(setting.key);
      return {
        value,
        set: (next) =>
          isSameJson(setting.encode(next), setting.encode(inherited))
            ? reset()
            : overrides.write(setting.key, setting.encode(next)),
        overridden: source === "campaign" ? { inherited, reset } : null,
      };
    };
  }

  return {
    subscribe(listener) {
      const stopSaved = saved.subscribe(listener);
      const stopOverrides = overrides.subscribe(listener);
      return () => {
        stopSaved();
        stopOverrides();
      };
    },
    reader: cachedReader(
      (): [SettingValues, SettingValues] => [savedValues(), overrides.values() ?? noValues],
      readCampaign,
    ),
  };
}

const SettingsScopeContext = createContext<SettingsScope>(globalScope);

export function SettingsScopeProvider({
  scope,
  children,
}: {
  scope: SettingsScope;
  children: ReactNode;
}) {
  return <SettingsScopeContext value={scope}>{children}</SettingsScopeContext>;
}

export function useSetting<Value>(setting: Setting<Value>): SettingHandle<Value> {
  const scope = use(SettingsScopeContext);
  const read = useSyncExternalStore(scope.subscribe, scope.reader);
  return read(setting);
}
