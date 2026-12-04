import { Item } from "@jaquelene/ui/item";
import { useId } from "react";
import type { Model } from "#bridge/providers.ts";
import type { FailureReason, ModelUsage, UsageKind } from "#bridge/usage.ts";
import { BrandLogo } from "#renderer/brands/brand-logo.tsx";
import { findOption } from "#renderer/models/model-choice.ts";
import { providers } from "#renderer/providers/providers.ts";
import { useStore } from "#renderer/store.ts";
import { formatCost, formatCount, formatTokenCount } from "#renderer/usage/format-usage.ts";
import { groupByKind } from "#renderer/usage/usage-kinds.ts";

const tables: Record<UsageKind, { title: string; count: string }> = {
  reply: { title: "Models", count: "Replies" },
  compaction: { title: "Compaction models", count: "Summaries" },
  image: { title: "Image models", count: "Images" },
};

function formatSpend(cost: number | null, model: Model | undefined) {
  if (cost !== 0) return formatCost(cost);
  return model?.pricing._tag === "Subscription" ? "Included" : "Free";
}

function getCells(
  { requests, inputTokens, outputTokens, cost }: ModelUsage,
  model: Model | undefined,
) {
  return [
    formatCount(requests),
    formatTokenCount(inputTokens),
    formatTokenCount(outputTokens),
    formatSpend(cost, model),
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

export function ModelTables({ models }: { models: readonly ModelUsage[] }) {
  return groupByKind(models).map(({ kind, records }) => (
    <ModelTable key={kind} kind={kind} models={records} />
  ));
}

function ModelTable({ kind, models }: { kind: UsageKind; models: readonly ModelUsage[] }) {
  const list = useStore(providers) ?? [];
  const titleId = useId();
  const { title, count } = tables[kind];
  const columns = [count, "Input", "Output", "Cost"];

  return (
    <Item.Section>
      <Item.SectionTitle id={titleId}>{title}</Item.SectionTitle>
      <Item.Group>
        <table aria-labelledby={titleId} className="w-full text-right tabular-nums">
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
                  {getCells(usage, model).map((cell, index) => (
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
