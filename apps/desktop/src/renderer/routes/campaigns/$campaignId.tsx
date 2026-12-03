import { createFileRoute, redirect } from "@tanstack/react-router";
import { CampaignPage } from "#renderer/campaigns/campaign-page.tsx";
import { CampaignTitle } from "#renderer/campaigns/campaign-title.tsx";
import { loadChatUsage } from "#renderer/chats/chat-usage.ts";
import { loadChat } from "#renderer/chats/chats.ts";
import { loadDraft } from "#renderer/chats/drafts.ts";
import { documents } from "#renderer/documents/documents.ts";
import { providers } from "#renderer/providers/providers.ts";

export const Route = createFileRoute("/campaigns/$campaignId")({
  staticData: { title: <CampaignTitle /> },
  preload: false,
  gcTime: 0,
  loader: async ({ params: { campaignId }, abortController: { signal } }) => {
    const [loadedChat, draft, usage] = await Promise.all([
      loadChat(campaignId, signal),
      loadDraft(campaignId, signal),
      loadChatUsage(campaignId),
      documents.load(),
      providers.load(),
    ]);
    if (!loadedChat) throw redirect({ to: "/", replace: true });
    return { loadedChat, draft, usage };
  },
  component: Campaign,
});

function Campaign() {
  const { loadedChat, draft, usage } = Route.useLoaderData();
  return (
    <CampaignPage key={loadedChat.chat.id} loadedChat={loadedChat} draft={draft} usage={usage} />
  );
}
