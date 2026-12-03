import type { ReplyUsage } from "#bridge/usage.ts";
import { formatUsageTotal } from "#renderer/chats/chat-usage.ts";
import { PanelRow } from "#renderer/side-panel/panel-card.tsx";
import { formatCost, formatTokenCount } from "#renderer/usage/format-usage.ts";

interface Props {
  replies: readonly ReplyUsage[];
}

export function ChatCostSummary({ replies }: Props) {
  return formatUsageTotal(replies, "cost", formatCost);
}

export function ChatUsageDetails({ replies }: Props) {
  return (
    <dl className="grid gap-2">
      <PanelRow label="Cost">{formatUsageTotal(replies, "cost", formatCost)}</PanelRow>
      <PanelRow label="Input">
        {formatUsageTotal(replies, "inputTokens", formatTokenCount)}
      </PanelRow>
      <PanelRow label="Output">
        {formatUsageTotal(replies, "outputTokens", formatTokenCount)}
      </PanelRow>
    </dl>
  );
}
