import { createFileRoute, redirect } from "@tanstack/react-router";
import { CampaignTitle } from "#renderer/campaigns/campaign-title.tsx";
import { deleteCampaignsPrompt } from "#renderer/campaigns/delete-campaigns-dialog.tsx";
import { ChatPage } from "#renderer/chats/chat-page.tsx";
import { loadChatUsage } from "#renderer/chats/chat-usage.ts";
import { loadChat } from "#renderer/chats/chats.ts";
import { loadDraft } from "#renderer/chats/drafts.ts";
import { documents } from "#renderer/documents/documents.ts";
import { providers } from "#renderer/providers/providers.ts";
import { loadChatStatistics } from "#renderer/statistics/chat-statistics.ts";

export const Route = createFileRoute("/campaigns/$campaignId")({
  staticData: { title: <CampaignTitle /> },
  preload: false,
  gcTime: 0,
  loader: async ({ params: { campaignId }, abortController: { signal } }) => {
    const [loadedChat, draft, usage, statistics] = await Promise.all([
      loadChat(campaignId, signal),
      loadDraft(campaignId, signal),
      loadChatUsage(campaignId),
      loadChatStatistics(campaignId),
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
  const { id, title } = loadedChat.chat;

  return (
    <ChatPage
      key={id}
      loadedChat={loadedChat}
      draft={draft}
      usage={usage}
      statistics={statistics}
      onDeleteAll={(finalFocus) => deleteCampaignsPrompt.open([{ id, name: title }], finalFocus)}
    />
  );
}
