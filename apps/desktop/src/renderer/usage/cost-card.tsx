import { UsageKind, type UsageSummary } from "#bridge/usage.ts";
import { SeriesItem } from "#renderer/series-item.tsx";
import { formatCost, formatRequests } from "#renderer/usage/format-usage.ts";
import { sumKnown } from "#renderer/usage/sum.ts";
import { UsageCard } from "#renderer/usage/usage-card.tsx";
import { UsageChart, type UsageSeries } from "#renderer/usage/usage-chart.tsx";

const series: Record<UsageKind, UsageSeries & { description: string }> = {
  reply: {
    label: "Replies",
    description: "Writing replies, including tool use",
    color: "bg-accent",
    getValue: ({ replyCost }) => replyCost,
  },
  image: {
    label: "Images",
    description: "Generating images",
    color: "bg-series-4",
    getValue: ({ imageCost }) => imageCost,
  },
};

export function CostCard({ range, periods, models }: UsageSummary) {
  const costOf = (kind: UsageKind) =>
    sumKnown(models.filter((model) => model.kind === kind).map(({ cost }) => cost));
  const kinds = UsageKind.literals.filter((kind) => models.some((model) => model.kind === kind));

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
          series={kinds.map((kind) => series[kind])}
          format={formatCost}
        />
      }
    >
      {kinds.length > 1 &&
        kinds.map((kind) => (
          <SeriesItem
            key={kind}
            label={series[kind].label}
            description={series[kind].description}
            color={series[kind].color}
            value={formatCost(costOf(kind))}
          />
        ))}
    </UsageCard>
  );
}
