import { byChatKind, type ChatKind, turnedOffProviders } from "#bridge/chats.ts";
import type { ProviderId } from "#bridge/providers.ts";
import { settingStore } from "#renderer/settings/setting-store.ts";
import { useStore } from "#renderer/store.ts";

const turnedOffStores = byChatKind((kind) => settingStore(turnedOffProviders[kind]));

export function useTurnedOffProviders(kind: ChatKind) {
  return useStore(turnedOffStores[kind]);
}

export function setProviderUse(kind: ChatKind, provider: ProviderId, isOn: boolean) {
  const store = turnedOffStores[kind];
  const others = store.get().filter((id) => id !== provider);
  store.set(isOn ? others : [...others, provider]);
}
