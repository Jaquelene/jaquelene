import { type ChatUsage, formatUsageTotal } from "#renderer/chats/chat-usage.ts";
import { StatisticRows } from "#renderer/statistics/statistics-page.tsx";
import { useStore } from "#renderer/store.ts";
import { formatCost, formatTokenCount } from "#renderer/usage/format-usage.ts";
import { sum } from "#renderer/usage/sum.ts";

export function SpendingSection({ usage }: { usage: ChatUsage }) {
  const replies = useStore(usage) ?? [];
  const costs = new Map<string, number>();
  for (const { kind, messageId, cost } of replies) {
    if (kind === "reply" && cost !== null) costs.set(messageId, (costs.get(messageId) ?? 0) + cost);
  }
  const averageCost = costs.size === 0 ? "–" : formatCost(sum([...costs.values()]) / costs.size);

  return (
    <StatisticRows
      title="Spending"
      rows={[
        { label: "Cost", value: formatUsageTotal(replies, "cost", formatCost) },
        { label: "Average reply cost", value: averageCost },
        {
          label: "Input tokens",
          value: formatUsageTotal(replies, "inputTokens", formatTokenCount),
        },
        {
          label: "Output tokens",
          value: formatUsageTotal(replies, "outputTokens", formatTokenCount),
        },
      ]}
    />
  );
}
