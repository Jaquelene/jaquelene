import { createFileRoute } from "@tanstack/react-router";
import { overallStatistics } from "#renderer/statistics/chat-statistics.ts";
import { StatisticsPage } from "#renderer/statistics/statistics-page.tsx";
import { overallStatisticSections } from "#renderer/statistics/statistics.ts";

export const Route = createFileRoute("/settings/statistics")({
  staticData: { title: "Statistics" },
  gcTime: 0,
  loader: overallStatistics.load,
  component: OverallStatistics,
});

function OverallStatistics() {
  return <StatisticsPage statistics={overallStatistics} sections={overallStatisticSections} />;
}
