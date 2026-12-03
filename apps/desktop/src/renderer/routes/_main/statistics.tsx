import { createFileRoute } from "@tanstack/react-router";
import { ItemPage } from "#renderer/app-shell/item-page.tsx";
import { loadLiveValue } from "#renderer/backend/live-value.ts";
import { StatisticsPage } from "#renderer/statistics/statistics-page.tsx";
import { overallStatisticSections } from "#renderer/statistics/statistics.ts";

export const Route = createFileRoute("/_main/statistics")({
  staticData: { title: "Statistics" },
  preload: false,
  gcTime: 0,
  loader: () => loadLiveValue((backend) => backend.WatchOverallStatistics()),
  component: OverallStatistics,
});

function OverallStatistics() {
  return (
    <ItemPage>
      <StatisticsPage statistics={Route.useLoaderData()} sections={overallStatisticSections} />
    </ItemPage>
  );
}
