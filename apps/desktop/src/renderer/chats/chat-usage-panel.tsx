import type { ReplyUsage } from "#bridge/usage.ts";
import { PanelRow } from "#renderer/side-panel/panel-card.tsx";
import { formatCost, formatTokenCount } from "#renderer/usage/format-usage.ts";
import { sumKnown } from "#renderer/usage/sum.ts";

type Measure = "cost" | "inputTokens" | "outputTokens";

function formatTotal(
  replies: readonly ReplyUsage[],
  measure: Measure,
  format: (total: number | null) => string,
) {
  if (replies.length === 0) return "–";
  const values = replies.map((reply) => reply[measure]);
  const total = sumKnown(values);
  const isPartial = total !== null && values.includes(null);
  return isPartial ? `${format(total)}+` : format(total);
}

interface Props {
  replies: readonly ReplyUsage[];
}

export function ChatCostSummary({ replies }: Props) {
  return formatTotal(replies, "cost", formatCost);
}

export function ChatUsageDetails({ replies }: Props) {
  return (
    <dl className="grid gap-2">
      <PanelRow label="Cost">
        <ChatCostSummary replies={replies} />
      </PanelRow>
      <PanelRow label="Input">{formatTotal(replies, "inputTokens", formatTokenCount)}</PanelRow>
      <PanelRow label="Output">{formatTotal(replies, "outputTokens", formatTokenCount)}</PanelRow>
    </dl>
  );
}
