import { Button } from "@jaquelene/ui/button";
import { Link } from "@tanstack/react-router";
import { Schema } from "effect";
import { campaignStatisticsLink } from "#renderer/campaigns/campaigns.ts";
import { createPreference } from "#renderer/preferences/preference.ts";
import { PanelCard, PanelRow } from "#renderer/side-panel/panel-card.tsx";
import type { LiveChatStatistics } from "#renderer/statistics/chat-statistics.ts";
import { headlineStatistics } from "#renderer/statistics/statistics.ts";
import { useStore } from "#renderer/store.ts";

const openPreference = createPreference("chat.panel.statistics", Schema.Boolean, true);

interface Props {
  campaignId: string;
  statistics: LiveChatStatistics;
}

export function StatisticsCard({ campaignId, statistics }: Props) {
  const values = useStore(statistics);

  return (
    <PanelCard title="Statistics" openPreference={openPreference}>
      <dl className="grid gap-2">
        {headlineStatistics.map(({ label, format }) => (
          <PanelRow key={label} label={label}>
            {values ? format(values) : "–"}
          </PanelRow>
        ))}
      </dl>
      <Button
        variant="ghost"
        nativeButton={false}
        render={<Link {...campaignStatisticsLink(campaignId)} />}
        className="-mx-2.5 justify-self-start text-muted"
      >
        All statistics
      </Button>
    </PanelCard>
  );
}
