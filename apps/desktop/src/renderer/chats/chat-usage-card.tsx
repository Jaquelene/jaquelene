import { Schema } from "effect";
import type { ReplyUsage } from "#bridge/usage.ts";
import { PanelCard, PanelRow } from "#renderer/side-panel/panel-card.tsx";
import { createPreference } from "#renderer/preferences/preference.ts";
import { formatCost, formatTokenCount } from "#renderer/usage/format-usage.ts";
import { sumKnown } from "#renderer/usage/sum.ts";

const openPreference = createPreference("chat.panel.usage", Schema.Boolean, true);

function formatTotal(values: readonly (number | null)[], format: (total: number | null) => string) {
  if (values.length === 0) return "–";
  const total = sumKnown(values);
  const isPartial = total !== null && values.includes(null);
  return isPartial ? `${format(total)}+` : format(total);
}

export function ChatUsageCard({ replies }: { replies: readonly ReplyUsage[] }) {
  const cost = replies.map((reply) => reply.cost);
  const input = replies.map((reply) => reply.inputTokens);
  const output = replies.map((reply) => reply.outputTokens);

  return (
    <PanelCard title="Usage" openPreference={openPreference}>
      <dl className="grid gap-2">
        <PanelRow label="Cost">{formatTotal(cost, formatCost)}</PanelRow>
        <PanelRow label="Input">{formatTotal(input, formatTokenCount)}</PanelRow>
        <PanelRow label="Output">{formatTotal(output, formatTokenCount)}</PanelRow>
      </dl>
    </PanelCard>
  );
}
