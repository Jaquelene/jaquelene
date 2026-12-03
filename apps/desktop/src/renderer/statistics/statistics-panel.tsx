import { Button } from "@jaquelene/ui/button";
import { Link } from "@tanstack/react-router";
import { campaignStatisticsLink } from "#renderer/campaigns/campaigns.ts";
import { PanelRow } from "#renderer/side-panel/panel-card.tsx";
import type { LiveChatStatistics } from "#renderer/statistics/chat-statistics.ts";
import { headlineStatistics, timePlayed } from "#renderer/statistics/statistics.ts";
import { useStore } from "#renderer/store.ts";

export function TimePlayedSummary({ statistics }: { statistics: LiveChatStatistics }) {
  const values = useStore(statistics);
  return values ? timePlayed.format(values) : "–";
}

interface Props {
  campaignId: string;
  statistics: LiveChatStatistics;
}

export function StatisticsDetails({ campaignId, statistics }: Props) {
  const values = useStore(statistics);

  return (
    <>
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
    </>
  );
}
