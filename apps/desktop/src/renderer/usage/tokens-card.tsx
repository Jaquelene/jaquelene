import { Item } from "@jaquelene/ui/item";
import type { UsageSummary } from "#bridge/usage.ts";
import { formatTokenCount } from "#renderer/usage/format-usage.ts";
import { sum, sumKnown } from "#renderer/usage/sum.ts";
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
      unknownReplies={sum(models.map(({ unknownTokens }) => unknownTokens))}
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
          <TokenItem
            series={input}
            description="What models read, including earlier messages"
            detail={cachedTokens ? `${formatTokenCount(cachedTokens)} from cache` : undefined}
            tokens={inputTokens}
          />
          <TokenItem
            series={output}
            description="What models wrote"
            detail={
              reasoningTokens ? `${formatTokenCount(reasoningTokens)} for thinking` : undefined
            }
            tokens={outputTokens}
          />
        </>
      )}
    </UsageCard>
  );
}

interface TokenItemProps {
  series: UsageSeries;
  description: string;
  detail: string | undefined;
  tokens: number | null;
}

function TokenItem({ series: { label, color }, description, detail, tokens }: TokenItemProps) {
  return (
    <Item.Root>
      <div className="flex min-w-0 gap-3">
        <span className={`mt-1.25 size-2.5 shrink-0 rounded-full ${color}`} />
        <Item.Content>
          <div>{label}</div>
          <Item.Description>
            {description}
            {detail && ` · ${detail}`}
          </Item.Description>
        </Item.Content>
      </div>
      <span className="text-muted tabular-nums">{formatTokenCount(tokens)}</span>
    </Item.Root>
  );
}
