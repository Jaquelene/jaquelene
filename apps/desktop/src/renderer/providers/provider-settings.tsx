import { Item } from "@jaquelene/ui/item";
import type { ReactNode } from "react";
import { type ProviderId, providerNames } from "#bridge/providers.ts";
import { ProviderUseSettings } from "#renderer/providers/provider-use-settings.tsx";
import { providers } from "#renderer/providers/providers.ts";
import { loadSettings } from "#renderer/settings/setting-store.ts";
import { UsageSettings } from "#renderer/usage/settings.tsx";
import { getUsage, usageFilter } from "#renderer/usage/usage.ts";

export function providerPage(id: ProviderId, connection: ReactNode, load?: () => Promise<unknown>) {
  return {
    staticData: { title: providerNames[id] },
    loader: () =>
      Promise.all([providers.load(), loadSettings(), getUsage(usageFilter(id)).load(), load?.()]),
    component: () => (
      <Item.Sections>
        {connection}
        <ProviderUseSettings id={id} />
        <UsageSettings provider={id} />
      </Item.Sections>
    ),
  };
}
