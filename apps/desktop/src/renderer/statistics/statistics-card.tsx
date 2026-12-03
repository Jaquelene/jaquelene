import { Schema } from "effect";
import type { ChatStatistics } from "#bridge/statistics.ts";
import { createPreference } from "#renderer/preferences/preference.ts";
import { PanelCard, PanelRow } from "#renderer/side-panel/panel-card.tsx";
import type { LiveChatStatistics } from "#renderer/statistics/chat-statistics.ts";
import { useStore } from "#renderer/store.ts";
import { formatCount } from "#renderer/usage/format-usage.ts";

const openPreference = createPreference("chat.panel.statistics", Schema.Boolean, true);

const rows: ReadonlyArray<readonly [string, keyof ChatStatistics]> = [
  ["Your messages", "userMessages"],
  ["Replies", "assistantMessages"],
  ["Edits", "edits"],
  ["Regenerations", "regenerations"],
];

export function StatisticsCard({ statistics }: { statistics: LiveChatStatistics }) {
  const values = useStore(statistics);

  return (
    <PanelCard title="Statistics" openPreference={openPreference}>
      <dl className="grid gap-2">
        {rows.map(([label, key]) => (
          <PanelRow key={key} label={label}>
            {values ? formatCount(values[key]) : "–"}
          </PanelRow>
        ))}
      </dl>
    </PanelCard>
  );
}
