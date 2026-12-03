import { type ChatUsage, formatUsageTotal } from "#renderer/chats/chat-usage.ts";
import { StatisticRows } from "#renderer/statistics/statistics-page.tsx";
import { useStore } from "#renderer/store.ts";
import { formatCost, formatTokenCount } from "#renderer/usage/format-usage.ts";
import { sum } from "#renderer/usage/sum.ts";

export function SpendingSection({ usage }: { usage: ChatUsage }) {
  const replies = useStore(usage) ?? [];
  const costs = replies.flatMap(({ kind, cost }) =>
    kind === "reply" && cost !== null ? [cost] : [],
  );
  const averageCost = costs.length === 0 ? "–" : formatCost(sum(costs) / costs.length);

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
