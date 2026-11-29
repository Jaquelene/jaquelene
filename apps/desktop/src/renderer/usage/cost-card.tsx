import type { UsageSummary } from "#bridge/usage.ts";
import { formatCost, formatReplies } from "#renderer/usage/format-usage.ts";
import { sum, sumKnown } from "#renderer/usage/sum.ts";
import { UsageCard } from "#renderer/usage/usage-card.tsx";
import { UsageChart, type UsageSeries } from "#renderer/usage/usage-chart.tsx";

const series: readonly UsageSeries[] = [
  { label: "Cost", color: "bg-accent", getValue: ({ cost }) => cost },
];

export function CostCard({ range, periods, models }: UsageSummary) {
  return (
    <UsageCard
      title="Cost"
      description={formatReplies(sum(models.map(({ requests }) => requests)))}
      unknownReplies={sum(models.map(({ unknownCosts }) => unknownCosts))}
      value={formatCost(sumKnown(models.map(({ cost }) => cost)))}
      chart={
        <UsageChart
          key={range}
          label="Cost"
          range={range}
          periods={periods}
          series={series}
          format={formatCost}
        />
      }
    />
  );
}
