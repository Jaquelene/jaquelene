import type { ReplyUsage } from "#bridge/usage.ts";
import { PanelRow } from "#renderer/side-panel/panel-card.tsx";
import { formatCost, formatTokenCount } from "#renderer/usage/format-usage.ts";
import { sumKnown } from "#renderer/usage/sum.ts";

function formatTotal(values: readonly (number | null)[], format: (total: number | null) => string) {
  if (values.length === 0) return "–";
  const total = sumKnown(values);
  const isPartial = total !== null && values.includes(null);
  return isPartial ? `${format(total)}+` : format(total);
}

interface Props {
  replies: readonly ReplyUsage[];
}

export function ChatCostSummary({ replies }: Props) {
  return formatTotal(
    replies.map((reply) => reply.cost),
    formatCost,
  );
}

export function ChatUsageDetails({ replies }: Props) {
  return (
    <dl className="grid gap-2">
      <PanelRow label="Cost">
        <ChatCostSummary replies={replies} />
      </PanelRow>
      <PanelRow label="Input">
        {formatTotal(
          replies.map((reply) => reply.inputTokens),
          formatTokenCount,
        )}
      </PanelRow>
      <PanelRow label="Output">
        {formatTotal(
          replies.map((reply) => reply.outputTokens),
          formatTokenCount,
        )}
      </PanelRow>
    </dl>
  );
}
