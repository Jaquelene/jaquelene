import { toasts } from "@jaquelene/ui/toast";
import type { LiveValue } from "#renderer/backend/live-value.ts";
import type { Store } from "#renderer/store.ts";

export function createSettingsFields<Settings extends object>(
  saved: LiveValue<Settings>,
  defaults: Settings,
  save: (settings: Settings) => Promise<unknown>,
  failure: string,
) {
  const current = () => saved.get() ?? defaults;
  return <Key extends keyof Settings>(key: Key): Store<Settings[Key]> => ({
    get: () => current()[key],
    subscribe: saved.subscribe,
    failure: saved.failure,
    set: (value) =>
      void save({ ...current(), [key]: value }).catch(() => toasts.add({ title: failure })),
  });
}
