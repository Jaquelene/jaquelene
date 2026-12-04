import type { ReplyUsage, UsageKind } from "#bridge/usage.ts";
import { formatUsageTotal } from "#renderer/chats/chat-usage.ts";
import { PanelRow } from "#renderer/side-panel/panel-card.tsx";
import { formatCost, formatTokenCount } from "#renderer/usage/format-usage.ts";
import { groupByKind, usageKinds } from "#renderer/usage/usage-kinds.ts";

interface Props {
  replies: readonly ReplyUsage[];
}

export function ChatCostSummary({ replies }: Props) {
  return formatUsageTotal(replies, "cost", formatCost);
}

function KindCostRow({ kind, records }: { kind: UsageKind; records: readonly ReplyUsage[] }) {
  const { label, color } = usageKinds[kind];
  return (
    <div className="flex justify-between gap-4 text-muted">
      <dt className="flex items-center gap-2.5 pl-0.5">
        <span className={`size-1.5 rounded-full ${color}`} />
        {label}
      </dt>
      <dd className="tabular-nums">{formatUsageTotal(records, "cost", formatCost)}</dd>
    </div>
  );
}

export function ChatUsageDetails({ replies }: Props) {
  const groups = groupByKind(replies);

  return (
    <dl className="grid gap-2">
      <PanelRow label="Cost">{formatUsageTotal(replies, "cost", formatCost)}</PanelRow>
      {groups.length > 1 && (
        <div className="grid gap-1.5 pb-1">
          {groups.map(({ kind, records }) => (
            <KindCostRow key={kind} kind={kind} records={records} />
          ))}
        </div>
      )}
      <PanelRow label="Input">
        {formatUsageTotal(replies, "inputTokens", formatTokenCount)}
      </PanelRow>
      <PanelRow label="Output">
        {formatUsageTotal(replies, "outputTokens", formatTokenCount)}
      </PanelRow>
    </dl>
  );
}
