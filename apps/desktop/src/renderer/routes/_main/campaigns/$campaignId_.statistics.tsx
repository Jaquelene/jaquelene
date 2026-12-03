import { createFileRoute, redirect } from "@tanstack/react-router";
import { ItemPage } from "#renderer/app-shell/item-page.tsx";
import { CampaignStatisticsPageName } from "#renderer/campaigns/campaign-title.tsx";
import { campaigns } from "#renderer/campaigns/campaigns.ts";
import { loadChatUsage } from "#renderer/chats/chat-usage.ts";
import { loadChatStatistics } from "#renderer/statistics/chat-statistics.ts";
import { SpendingSection } from "#renderer/statistics/spending-section.tsx";
import { StatisticsPage } from "#renderer/statistics/statistics-page.tsx";
import { chatStatisticSections } from "#renderer/statistics/statistics.ts";

export const Route = createFileRoute("/_main/campaigns/$campaignId_/statistics")({
  staticData: { title: "Statistics", name: CampaignStatisticsPageName },
  preload: false,
  gcTime: 0,
  loader: async ({ params: { campaignId } }) => {
    const [statistics, usage] = await Promise.all([
      loadChatStatistics(campaignId),
      loadChatUsage(campaignId),
      campaigns.load(),
    ]);
    if (!campaigns.get()?.some(({ id }) => id === campaignId)) {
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
