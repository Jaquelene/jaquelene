import { Item } from "@jaquelene/ui/item";
import type { FailureReason, ModelUsage } from "#bridge/usage.ts";
import { BrandLogo } from "#renderer/brands/brand-logo.tsx";
import { findOption } from "#renderer/models/model-choice.ts";
import { providers } from "#renderer/providers/providers.ts";
import { useStore } from "#renderer/store.ts";
import { formatCost, formatCount, formatTokenCount } from "#renderer/usage/format-usage.ts";

const columns = ["Replies", "Input", "Output", "Cost"];

function getCells({ requests, inputTokens, outputTokens, cost }: ModelUsage) {
  return [
    formatCount(requests),
    formatTokenCount(inputTokens),
    formatTokenCount(outputTokens),
    cost === 0 ? "Free" : formatCost(cost),
  ];
}

const failureLabels: Record<FailureReason, string> = {
  setup: "needed setup",
  limit: "hit a limit",
  unavailable: "unavailable",
  tooLong: "too long",
  blocked: "blocked",
  other: "failed",
};

function describeOutcomes({ failures, stopped }: ModelUsage) {
  const outcomes = failures.map(
    ({ reason, count }) => `${formatCount(count)} ${failureLabels[reason]}`,
  );
  if (stopped > 0) outcomes.push(`${formatCount(stopped)} stopped`);
  return outcomes.join(" · ");
}

export function ModelTable({ models }: { models: readonly ModelUsage[] }) {
  const list = useStore(providers) ?? [];

  return (
    <Item.Section>
      <Item.SectionTitle id="usage-models">Models</Item.SectionTitle>
      <Item.Group>
        <table aria-labelledby="usage-models" className="w-full text-right tabular-nums">
          <thead className="text-muted">
            <tr className="border-b border-line">
              <th scope="col" className="w-full py-3 text-left">
                Model
              </th>
              {columns.map((column) => (
                <th key={column} scope="col" className="py-3 pl-5">
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {models.map((usage) => {
              const { provider, model: id } = usage;
              const model = findOption(list, { provider, model: id, effort: null })?.model;
              const name = model?.name ?? id;
              const outcomes = describeOutcomes(usage);
              return (
                <tr key={`${provider}/${id}`}>
                  <th scope="row" className="max-w-0 py-3">
                    <div className="flex items-center gap-3">
                      <BrandLogo brand={model?.maker ?? { id, name }} />
                      <div className="grid min-w-0 text-left">
                        <span className="truncate">{name}</span>
                        {outcomes && <span className="truncate text-muted">{outcomes}</span>}
                      </div>
                    </div>
                  </th>
                  {getCells(usage).map((cell, index) => (
                    <td key={columns[index]} className="py-3 pl-5 whitespace-nowrap">
                      {cell}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </Item.Group>
    </Item.Section>
  );
}
