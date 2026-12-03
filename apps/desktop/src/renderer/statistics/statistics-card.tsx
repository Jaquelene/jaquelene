import { Duration, Schema } from "effect";
import type { ChatStatistics } from "#bridge/statistics.ts";
import { createPreference } from "#renderer/preferences/preference.ts";
import { PanelCard, PanelRow } from "#renderer/side-panel/panel-card.tsx";
import type { LiveChatStatistics } from "#renderer/statistics/chat-statistics.ts";
import { useStore } from "#renderer/store.ts";
import { formatCount } from "#renderer/usage/format-usage.ts";

const openPreference = createPreference("chat.panel.statistics", Schema.Boolean, true);

const minute = Duration.toMillis("1 minute");
const hour = Duration.toMillis("1 hour");
const hourFormat = new Intl.NumberFormat("en", { style: "unit", unit: "hour" });
const minuteFormat = new Intl.NumberFormat("en", { style: "unit", unit: "minute" });

function formatDuration(millis: number) {
  const hours = Math.floor(millis / hour);
  const minutes = minuteFormat.format(Math.floor((millis % hour) / minute));
  return hours === 0 ? minutes : `${hourFormat.format(hours)} ${minutes}`;
}

const rows: ReadonlyArray<readonly [string, (statistics: ChatStatistics) => string]> = [
  ["Your messages", ({ userMessages }) => formatCount(userMessages)],
  ["Replies", ({ assistantMessages }) => formatCount(assistantMessages)],
  ["Edits", ({ edits }) => formatCount(edits)],
  ["Regenerations", ({ regenerations }) => formatCount(regenerations)],
  ["Sessions", ({ sessions }) => formatCount(sessions)],
  ["Time played", ({ playTime }) => formatDuration(playTime)],
];

export function StatisticsCard({ statistics }: { statistics: LiveChatStatistics }) {
  const values = useStore(statistics);

  return (
    <PanelCard title="Statistics" openPreference={openPreference}>
      <dl className="grid gap-2">
        {rows.map(([label, format]) => (
          <PanelRow key={label} label={label}>
            {values ? format(values) : "–"}
          </PanelRow>
        ))}
      </dl>
    </PanelCard>
  );
}
