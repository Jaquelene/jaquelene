import { createFileRoute, redirect } from "@tanstack/react-router";
import { CampaignPage } from "#renderer/campaigns/campaign-page.tsx";
import { CampaignTitle } from "#renderer/campaigns/campaign-title.tsx";
import { chatKnowledge } from "#renderer/chats/chat-knowledge.ts";
import { chatContextTokens, chatUsage } from "#renderer/chats/chat-usage.ts";
import { liveChat } from "#renderer/chats/chats.ts";
import { loadDraft } from "#renderer/chats/drafts.ts";
import { documents } from "#renderer/documents/documents.ts";
import { providers } from "#renderer/providers/providers.ts";
import { chatStatistics } from "#renderer/statistics/chat-statistics.ts";

export const Route = createFileRoute("/_main/campaigns/$campaignId")({
  staticData: { title: <CampaignTitle />, immersive: true },
  gcTime: 0,
  loader: async ({ params: { campaignId } }) => {
    const knowledge = chatKnowledge(campaignId);
    const usage = chatUsage(campaignId);
    const contextTokens = chatContextTokens(campaignId);
    const statistics = chatStatistics(campaignId);
    const [loadedChat, draft] = await Promise.all([
      liveChat(campaignId).load(),
      loadDraft(campaignId),
      knowledge.load(),
      usage.load(),
      contextTokens.load(),
      statistics.load(),
      documents.load(),
      providers.load(),
    ]);
    if (!loadedChat) throw redirect({ to: "/", replace: true });
    return { loadedChat, knowledge, draft, usage, contextTokens, statistics };
  },
  component: Campaign,
});

function Campaign() {
  const { loadedChat, knowledge, draft, usage, contextTokens, statistics } = Route.useLoaderData();
  return (
    <CampaignPage
      key={loadedChat.chat.id}
      loadedChat={loadedChat}
      knowledge={knowledge}
      draft={draft}
      usage={usage}
      contextTokens={contextTokens}
      statistics={statistics}
    />
  );
}
