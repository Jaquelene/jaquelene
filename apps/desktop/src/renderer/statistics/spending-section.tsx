import type { ChatUsageRecord } from "#bridge/usage.ts";
import { type ChatUsage, formatUsageTotal } from "#renderer/chats/chat-usage.ts";
import { StatisticRows } from "#renderer/statistics/statistics-page.tsx";
import { useStore } from "#renderer/store.ts";
import { formatCost, formatCount, formatTokenCount } from "#renderer/usage/format-usage.ts";
import { sum } from "#renderer/usage/sum.ts";

function averageReplyCost(replies: readonly ChatUsageRecord[]) {
  const costs = new Map<string, number>();
  for (const { messageId, cost } of replies) {
    if (cost !== null) costs.set(messageId, (costs.get(messageId) ?? 0) + cost);
  }
  return costs.size === 0 ? "–" : formatCost(sum([...costs.values()]) / costs.size);
}

export function SpendingSection({ usage }: { usage: ChatUsage }) {
  const records = useStore(usage) ?? [];
  const replies = records.filter(({ kind }) => kind === "reply");
  const compactions = records.filter(({ kind }) => kind === "compaction");
  const images = records.filter(({ kind }) => kind === "image");

  return (
    <StatisticRows
      title="Spending"
      rows={[
        { label: "Cost", value: formatUsageTotal(records, "cost", formatCost) },
        { label: "Reply cost", value: formatUsageTotal(replies, "cost", formatCost) },
        { label: "Average reply cost", value: averageReplyCost(replies) },
        { label: "Compaction cost", value: formatUsageTotal(compactions, "cost", formatCost) },
        { label: "Image cost", value: formatUsageTotal(images, "cost", formatCost) },
        {
          label: "Images generated",
          value: formatCount(images.filter(({ outcome }) => outcome === "complete").length),
        },
        {
          label: "Input tokens",
          value: formatUsageTotal(records, "inputTokens", formatTokenCount),
        },
        {
          label: "Output tokens",
          value: formatUsageTotal(records, "outputTokens", formatTokenCount),
        },
      ]}
    />
  );
}
