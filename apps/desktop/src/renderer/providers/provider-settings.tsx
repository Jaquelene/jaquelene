import { Item } from "@jaquelene/ui/item";
import type { ReactNode } from "react";
import type { ProviderId } from "#bridge/providers.ts";
import { ProviderUseSettings } from "#renderer/providers/provider-use-settings.tsx";
import { providers } from "#renderer/providers/providers.ts";
import { turnedOffProviders } from "#renderer/providers/turned-off-providers.ts";
import { usageFilter, UsageSettings } from "#renderer/usage/settings.tsx";
import { getUsage } from "#renderer/usage/usage.ts";

export function loadProviderSettings(id: ProviderId) {
  return Promise.all([
    providers.load(),
    turnedOffProviders.load(),
    getUsage(usageFilter(id)).load(),
  ]);
}

export function ProviderSettings({ id, children }: { id: ProviderId; children: ReactNode }) {
  return (
    <Item.Sections>
      {children}
      <ProviderUseSettings id={id} />
      <UsageSettings provider={id} />
    </Item.Sections>
  );
}
