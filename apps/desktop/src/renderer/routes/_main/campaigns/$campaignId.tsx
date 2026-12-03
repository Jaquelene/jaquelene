import { createFileRoute, redirect } from "@tanstack/react-router";
import { CampaignPage } from "#renderer/campaigns/campaign-page.tsx";
import { CampaignPageName, CampaignTitle } from "#renderer/campaigns/campaign-title.tsx";
import { loadChatUsage } from "#renderer/chats/chat-usage.ts";
import { loadChat } from "#renderer/chats/chats.ts";
import { loadDraft } from "#renderer/chats/drafts.ts";
import { documents } from "#renderer/documents/documents.ts";
import { narrators } from "#renderer/narrators/narrators.ts";
import { providers } from "#renderer/providers/providers.ts";
import { loadChatStatistics } from "#renderer/statistics/chat-statistics.ts";

export const Route = createFileRoute("/_main/campaigns/$campaignId")({
  staticData: { title: <CampaignTitle />, name: CampaignPageName },
  preload: false,
  gcTime: 0,
  loader: async ({ params: { campaignId }, abortController: { signal } }) => {
    const [loadedChat, draft, usage, statistics] = await Promise.all([
      loadChat(campaignId, signal),
      loadDraft(campaignId),
      loadChatUsage(campaignId),
      loadChatStatistics(campaignId),
      documents.load(),
      narrators.load(),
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
