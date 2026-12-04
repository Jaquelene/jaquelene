import { createFileRoute, redirect } from "@tanstack/react-router";
import { ItemPage } from "#renderer/app-shell/item-page.tsx";
import { campaigns } from "#renderer/campaigns/campaigns.ts";
import { chatUsage } from "#renderer/chats/chat-usage.ts";
import { chatStatistics } from "#renderer/statistics/chat-statistics.ts";
import { SpendingSection } from "#renderer/statistics/spending-section.tsx";
import { StatisticsPage } from "#renderer/statistics/statistics-page.tsx";
import { chatStatisticSections } from "#renderer/statistics/statistics.ts";

export const Route = createFileRoute("/_main/campaigns/$campaignId_/statistics")({
  staticData: { title: "Statistics" },
  gcTime: 0,
  loader: async ({ params: { campaignId } }) => {
    const statistics = chatStatistics(campaignId);
    const usage = chatUsage(campaignId);
    const [knownCampaigns] = await Promise.all([campaigns.load(), statistics.load(), usage.load()]);
    if (!knownCampaigns.some(({ id }) => id === campaignId)) {
      throw redirect({ to: "/", replace: true });
    }
    return { statistics, usage };
  },
  component: CampaignStatistics,
});

function CampaignStatistics() {
  const { statistics, usage } = Route.useLoaderData();
  return (
    <ItemPage>
      <StatisticsPage statistics={statistics} sections={chatStatisticSections}>
        <SpendingSection usage={usage} />
      </StatisticsPage>
    </ItemPage>
  );
}
