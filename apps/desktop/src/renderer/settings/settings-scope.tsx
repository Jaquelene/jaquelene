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
import { createSettingsSource, type SettingsSource } from "#renderer/settings/settings-source.ts";

export interface SettingHandle<Value> {
  readonly value: Value;
  readonly set: (value: Value) => void;
  readonly overridden: { readonly inherited: Value; readonly reset: () => void } | null;
}

export interface SettingsScope {
  readonly name: "global" | "campaign";
  readonly subscribe: (listener: () => void) => () => void;
  readonly snapshot: () => unknown;
  readonly read: <Value>(setting: Setting<Value>) => SettingHandle<Value>;
}

export interface CampaignScope extends SettingsScope {
  readonly overrides: SettingsSource;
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

export const globalSettings = {
  get: <Value,>(setting: Setting<Value>) => resolve(setting, [globalLayer(savedValues())]).value,
  set: <Value,>(setting: Setting<Value>, value: Value) =>
    saved.write(setting.key, setting.encode(value)),
};

export const globalScope: SettingsScope = {
  name: "global",
  subscribe: saved.subscribe,
  snapshot: saved.values,
  read: (setting) => ({
    value: globalSettings.get(setting),
    set: (value) => globalSettings.set(setting, value),
    overridden: null,
  }),
};

function isSame<Value>(setting: Setting<Value>, a: Value, b: Value) {
  return JSON.stringify(setting.encode(a)) === JSON.stringify(setting.encode(b));
}

export function createCampaignScope(chatId: string): CampaignScope {
  const overrides = createSettingsSource(
    createLiveValue((backend) => backend.WatchCampaignSettings({ chatId })),
    {
      write: (key, value) =>
        callBackend((backend) => backend.SetCampaignSetting({ chatId, key, value })),
      clear: (key) => callBackend((backend) => backend.ClearCampaignSetting({ chatId, key })),
    },
  );
  let shown: { saved: unknown; overrides: unknown } | undefined;

  return {
    name: "campaign",
    overrides,
    subscribe(listener) {
      const stopSaved = saved.subscribe(listener);
      const stopOverrides = overrides.subscribe(listener);
      return () => {
        stopSaved();
        stopOverrides();
      };
    },
    snapshot() {
      const current = { saved: saved.values(), overrides: overrides.values() };
      if (!shown || shown.saved !== current.saved || shown.overrides !== current.overrides) {
        shown = current;
      }
      return shown;
    },
    read(setting) {
      if (!campaignOverrides.accepts(setting.key)) return globalScope.read(setting);
      const inherited = globalSettings.get(setting);
      const layers = [scopeLayer(campaignOverrides, overrides.values() ?? noValues)];
      const { value, source } = resolve(setting, [...layers, globalLayer(savedValues())]);
      const reset = () => overrides.clear(setting.key);
      return {
        value,
        set: (next) =>
          isSame(setting, next, inherited)
            ? reset()
            : overrides.write(setting.key, setting.encode(next)),
        overridden: source === "campaign" ? { inherited, reset } : null,
      };
    },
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

export function useSettingsScope() {
  return use(SettingsScopeContext);
}

export function useSetting<Value>(setting: Setting<Value>): SettingHandle<Value> {
  const scope = useSettingsScope();
  useSyncExternalStore(scope.subscribe, scope.snapshot);
  return scope.read(setting);
}

export function useHasOverrides({ overrides }: CampaignScope) {
  const values = useSyncExternalStore(overrides.subscribe, overrides.values);
  return values !== undefined && Object.keys(values).length > 0;
}
