import { Item } from "@jaquelene/ui/item";
import { Tabs } from "@jaquelene/ui/tabs";
import { useState } from "react";
import type { ProviderId } from "#bridge/providers.ts";
import { UsageRange, UsageSource, type UsageSummary } from "#bridge/usage.ts";
import { chatKindLabels } from "#renderer/chats/chat-kind-labels.ts";
import { ChoiceSelect } from "#renderer/preferences/choice-select.tsx";
import { usePreference } from "#renderer/preferences/preference.ts";
import { useStore } from "#renderer/store.ts";
import { CostCard } from "#renderer/usage/cost-card.tsx";
import { ModelTables } from "#renderer/usage/model-table.tsx";
import { TokensCard } from "#renderer/usage/tokens-card.tsx";
import { getUsage, isShared, usageFilter, usageRange, usageSource } from "#renderer/usage/usage.ts";

const rangeLabels: Record<UsageRange, string> = {
  sevenDays: "7 days",
  thirtyDays: "30 days",
  allTime: "All time",
};

const sourceLabels: Record<UsageSource, string> = { all: "All chats", ...chatKindLabels };

export function UsageSettings({ provider }: { provider: ProviderId }) {
  const [range, setRange] = usePreference(usageRange);
  const [source, setSource] = usePreference(usageSource);
  const current = useStore(getUsage(usageFilter(provider, range, source)));
  const [shown, setShown] = useState(current);
  if (current !== undefined && current !== shown) setShown(current);

  return (
    <Item.Section>
      <Item.SectionTitle>Usage</Item.SectionTitle>
      <Tabs.Root value={range} onValueChange={setRange} render={<Item.Sections />}>
        <div className="flex items-center justify-between gap-2">
          <Tabs.List aria-label="Time range">
            {UsageRange.literals.map((option) => (
              <Tabs.Tab key={option} value={option}>
                {rangeLabels[option]}
              </Tabs.Tab>
            ))}
            <Tabs.Indicator />
          </Tabs.List>
          {isShared(provider) && (
            <ChoiceSelect
              value={source}
              onChange={setSource}
              label="Chats"
              options={UsageSource.literals}
              getLabel={(option) => sourceLabels[option]}
            />
          )}
        </div>
        <Tabs.Panel value={range} tabIndex={-1} className="outline-none" render={<Item.Sections />}>
          {shown === null && <Message isError>Couldn’t load your usage.</Message>}
          {shown && <Summary {...shown} />}
        </Tabs.Panel>
      </Tabs.Root>
    </Item.Section>
  );
}

function Message({ isError, children }: { isError?: boolean; children: string }) {
  return (
    <Item.Group>
      <Item.Root className={isError ? "text-danger" : "text-muted"}>{children}</Item.Root>
    </Item.Group>
  );
}

function Summary(summary: UsageSummary) {
  if (summary.models.length === 0) return <Message>No usage in this time range</Message>;

  return (
    <>
      <CostCard {...summary} />
      <TokensCard {...summary} />
      <ModelTables models={summary.models} />
    </>
  );
}
