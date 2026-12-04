import type { UsageKind, UsagePeriod, UsageSummary } from "#bridge/usage.ts";
import { SeriesItem } from "#renderer/series-item.tsx";
import { formatCost, formatRequests } from "#renderer/usage/format-usage.ts";
import { sumKnown } from "#renderer/usage/sum.ts";
import { UsageCard } from "#renderer/usage/usage-card.tsx";
import { UsageChart } from "#renderer/usage/usage-chart.tsx";
import { groupByKind, usageKinds } from "#renderer/usage/usage-kinds.ts";

const periodCosts: Record<UsageKind, (period: UsagePeriod) => number | null> = {
  reply: ({ replyCost }) => replyCost,
  compaction: ({ compactionCost }) => compactionCost,
  image: ({ imageCost }) => imageCost,
};

export function CostCard({ range, periods, models }: UsageSummary) {
  const groups = groupByKind(models);

  return (
    <UsageCard
      title="Cost"
      description={formatRequests(models, ({ requests }) => requests)}
      unknownFor={formatRequests(models, ({ unknownCosts }) => unknownCosts)}
      value={formatCost(sumKnown(models.map(({ cost }) => cost)))}
      chart={
        <UsageChart
          key={range}
          label="Cost"
          range={range}
          periods={periods}
          series={groups.map(({ kind }) => ({ ...usageKinds[kind], getValue: periodCosts[kind] }))}
          format={formatCost}
        />
      }
    >
      {groups.length > 1 &&
        groups.map(({ kind, records }) => (
          <SeriesItem
            key={kind}
            label={usageKinds[kind].label}
            description={usageKinds[kind].description}
            color={usageKinds[kind].color}
            value={formatCost(sumKnown(records.map(({ cost }) => cost)))}
          />
        ))}
    </UsageCard>
  );
}
