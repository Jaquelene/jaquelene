import { Item } from "@jaquelene/ui/item";
import { SegmentedControl } from "@jaquelene/ui/segmented-control";
import { useState } from "react";
import { UsageRange, type UsageSummary } from "#bridge/usage.ts";
import { formatTokens } from "#renderer/format-tokens.ts";
import { usePreference } from "#renderer/preferences/preference.ts";
import { useStore } from "#renderer/store.ts";
import { CostChart } from "#renderer/usage/cost-chart.tsx";
import { formatCost, formatReplies } from "#renderer/usage/format-usage.ts";
import { ModelList } from "#renderer/usage/model-list.tsx";
import { usageByRange, usageRange } from "#renderer/usage/usage.ts";

const rangeLabels: Record<UsageRange, string> = {
  sevenDays: "7 days",
  thirtyDays: "30 days",
  allTime: "All time",
};

export function UsageSettings() {
  const [range, setRange] = usePreference(usageRange);
  const current = useStore(usageByRange[range]);
  const [shown, setShown] = useState(current);
  if (current !== undefined && current !== shown) setShown(current);

  return (
    <div className="grid gap-6">
      <SegmentedControl.Root aria-label="Time range" value={range} onValueChange={setRange}>
        {UsageRange.literals.map((option) => (
          <SegmentedControl.Item key={option} value={option}>
            {rangeLabels[option]}
          </SegmentedControl.Item>
        ))}
      </SegmentedControl.Root>
      {shown === null && <Message isError>Couldn’t load your usage.</Message>}
      {shown && <Summary summary={shown} />}
    </div>
  );
}

function Message({ isError, children }: { isError?: boolean; children: string }) {
  return (
    <Item.Group>
      <Item.Root className={isError ? "text-danger" : "text-muted"}>{children}</Item.Root>
    </Item.Group>
  );
}

function sum(values: readonly number[]) {
  return values.reduce((total, value) => total + value, 0);
}

function sumKnown(values: readonly (number | null)[]) {
  const known = values.filter((value) => value !== null);
  return known.length > 0 ? sum(known) : null;
}

function Summary({ summary: { range, periods, models } }: { summary: UsageSummary }) {
  if (models.length === 0) return <Message>No usage in this time range</Message>;

  const replies = sum(models.map(({ requests }) => requests));
  const incompleteReplies = sum(models.map(({ incompleteRequests }) => incompleteRequests));
  const tokens = sumKnown(models.flatMap((model) => [model.inputTokens, model.outputTokens]));
  const details = [formatReplies(replies)];
  if (tokens !== null) details.push(`${formatTokens(tokens)} tokens`);

  return (
    <>
      <Item.Group>
        <div className="grid gap-6 py-4">
          <div>
            <div className="text-muted">Total spent</div>
            <div className="text-4xl font-semibold tracking-tight">
              {formatCost(sumKnown(models.map(({ cost }) => cost)))}
            </div>
            <div className="mt-1 text-xs text-muted">{details.join(" · ")}</div>
          </div>
          <CostChart range={range} periods={periods} />
        </div>
      </Item.Group>
      <ModelList models={models} />
      <p className="px-4 text-xs text-muted">
        Only includes usage in Jaquelene.
        {incompleteReplies > 0 &&
          ` Costs or token counts are missing for ${formatReplies(incompleteReplies)}.`}
      </p>
    </>
  );
}
