import { toasts } from "@jaquelene/ui/toast";
import { type ChatKind, defaultTurnedOffProviders } from "#bridge/chats.ts";
import type { ProviderId } from "#bridge/providers.ts";
import { callBackend } from "#renderer/backend/client.ts";
import { createLiveValue } from "#renderer/backend/live-value.ts";
import { useStore } from "#renderer/store.ts";

export const turnedOffProviders = createLiveValue((backend) => backend.WatchTurnedOffProviders());

export function useTurnedOffProviders() {
  return useStore(turnedOffProviders) ?? defaultTurnedOffProviders;
}

export function setProviderUse(kind: ChatKind, provider: ProviderId, isOn: boolean) {
  const current = turnedOffProviders.get() ?? defaultTurnedOffProviders;
  const others = current[kind].filter((id) => id !== provider);
  const turnedOff = { ...current, [kind]: isOn ? others : [...others, provider] };
  void callBackend((backend) => backend.SetTurnedOffProviders({ turnedOff })).catch(() =>
    toasts.add({ title: "Couldn’t change where this provider is used" }),
  );
}
