import { createFileRoute, redirect } from "@tanstack/react-router";
import { CampaignPage } from "#renderer/campaigns/campaign-page.tsx";
import { CampaignTitle } from "#renderer/campaigns/campaign-title.tsx";
import { chatUsage } from "#renderer/chats/chat-usage.ts";
import { liveChat } from "#renderer/chats/chats.ts";
import { loadDraft } from "#renderer/chats/drafts.ts";
import { documents } from "#renderer/documents/documents.ts";
import { providers } from "#renderer/providers/providers.ts";
import { chatStatistics } from "#renderer/statistics/chat-statistics.ts";

export const Route = createFileRoute("/_main/campaigns/$campaignId")({
  staticData: { title: <CampaignTitle /> },
  gcTime: 0,
  loader: async ({ params: { campaignId } }) => {
    const usage = chatUsage(campaignId);
    const statistics = chatStatistics(campaignId);
    const [loadedChat, draft] = await Promise.all([
      liveChat(campaignId).load(),
      loadDraft(campaignId),
      usage.load(),
      statistics.load(),
      documents.load(),
      providers.load(),
    ]);
    if (!loadedChat) throw redirect({ to: "/", replace: true });
    return { loadedChat, draft, usage, statistics };
  },
  component: Campaign,
});

function Campaign() {
  const { loadedChat, draft, usage, statistics } = Route.useLoaderData();
  return (
    <CampaignPage
      key={loadedChat.chat.id}
      loadedChat={loadedChat}
      draft={draft}
      usage={usage}
      statistics={statistics}
    />
  );
}
