import { Item } from "@jaquelene/ui/item";
import type { ModelUsage } from "#bridge/usage.ts";
import { BrandLogo } from "#renderer/brands/brand-logo.tsx";
import { formatTokens } from "#renderer/format-tokens.ts";
import { findOption } from "#renderer/models/model-choice.ts";
import { providers } from "#renderer/providers/providers.ts";
import { useStore } from "#renderer/store.ts";
import { formatCost, formatReplies } from "#renderer/usage/format-usage.ts";

function describe({ requests, inputTokens, outputTokens }: ModelUsage) {
  const details = [formatReplies(requests)];
  if (inputTokens !== null) details.push(`${formatTokens(inputTokens)} in`);
  if (outputTokens !== null) details.push(`${formatTokens(outputTokens)} out`);
  return details.join(" · ");
}

export function ModelList({ models }: { models: readonly ModelUsage[] }) {
  const list = useStore(providers) ?? [];

  return (
    <Item.Section>
      <Item.SectionTitle>Models</Item.SectionTitle>
      <Item.Group>
        {models.map((usage) => {
          const { provider, model: id, cost } = usage;
          const model = findOption(list, { provider, model: id, effort: null })?.model;
          const name = model?.name ?? id;
          return (
            <Item.Root key={`${provider}/${id}`}>
              <div className="flex min-w-0 items-center gap-3">
                <BrandLogo brand={model?.maker ?? { id, name }} />
                <Item.Content>
                  <div className="truncate">{name}</div>
                  <Item.Description>{describe(usage)}</Item.Description>
                </Item.Content>
              </div>
              <span className="shrink-0 tabular-nums">
                {cost === 0 ? "Free" : formatCost(cost)}
              </span>
            </Item.Root>
          );
        })}
      </Item.Group>
    </Item.Section>
  );
}
