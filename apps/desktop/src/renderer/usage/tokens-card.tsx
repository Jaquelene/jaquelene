import type { UsageSummary } from "#bridge/usage.ts";
import { SeriesItem } from "#renderer/series-item.tsx";
import { formatRequests, formatTokenCount } from "#renderer/usage/format-usage.ts";
import { sumKnown } from "#renderer/usage/sum.ts";
import { UsageCard } from "#renderer/usage/usage-card.tsx";
import { UsageChart, type UsageSeries } from "#renderer/usage/usage-chart.tsx";

const input: UsageSeries = {
  label: "Input",
  color: "bg-series-3",
  getValue: ({ inputTokens }) => inputTokens,
};
const output: UsageSeries = {
  label: "Output",
  color: "bg-series-2",
  getValue: ({ outputTokens }) => outputTokens,
};

function describe(description: string, tokens: number | null, use: string) {
  return tokens ? `${description} · ${formatTokenCount(tokens)} ${use}` : description;
}

export function TokensCard({ range, periods, models }: UsageSummary) {
  const inputTokens = sumKnown(models.map((model) => model.inputTokens));
  const cachedTokens = sumKnown(models.map((model) => model.cachedInputTokens));
  const outputTokens = sumKnown(models.map((model) => model.outputTokens));
  const reasoningTokens = sumKnown(models.map((model) => model.reasoningTokens));
  const tokens = sumKnown([inputTokens, outputTokens]);

  return (
    <UsageCard
      title="Tokens"
      description="Small pieces of text that models read and write"
      unknownFor={formatRequests(models, ({ unknownTokens }) => unknownTokens)}
      value={formatTokenCount(tokens)}
      chart={
        <UsageChart
          key={range}
          label="Tokens"
          range={range}
          periods={periods}
          series={[input, output]}
          format={formatTokenCount}
        />
      }
    >
      {tokens !== null && (
        <>
          <SeriesItem
            label={input.label}
            description={describe(
              "What models read, including earlier messages",
              cachedTokens,
              "from cache",
            )}
            color={input.color}
            value={formatTokenCount(inputTokens)}
          />
          <SeriesItem
            label={output.label}
            description={describe("What models wrote", reasoningTokens, "for thinking")}
            color={output.color}
            value={formatTokenCount(outputTokens)}
          />
        </>
      )}
    </UsageCard>
  );
}
