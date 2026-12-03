import { createFileRoute, redirect } from "@tanstack/react-router";
import { ItemPage } from "#renderer/app-shell/item-page.tsx";
import { campaigns } from "#renderer/campaigns/campaigns.ts";
import { loadChatStatistics } from "#renderer/statistics/chat-statistics.ts";
import { StatisticsPage } from "#renderer/statistics/statistics-page.tsx";
import { chatStatisticSections } from "#renderer/statistics/statistics.ts";

export const Route = createFileRoute("/_main/campaigns/$campaignId_/statistics")({
  staticData: { title: "Statistics" },
  preload: false,
  gcTime: 0,
  loader: async ({ params: { campaignId } }) => {
    const [statistics] = await Promise.all([loadChatStatistics(campaignId), campaigns.load()]);
    if (!campaigns.get()?.some(({ id }) => id === campaignId)) {
      throw redirect({ to: "/", replace: true });
    }
    return statistics;
  },
  component: CampaignStatistics,
});

function CampaignStatistics() {
  return (
    <ItemPage>
      <StatisticsPage statistics={Route.useLoaderData()} sections={chatStatisticSections} />
    </ItemPage>
  );
}
