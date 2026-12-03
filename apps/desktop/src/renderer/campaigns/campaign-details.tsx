import type { ChatMessage } from "#bridge/chats.ts";
import { CampaignCoverCard } from "#renderer/campaigns/campaign-cover-card.tsx";
import type { CampaignDocumentSource } from "#renderer/campaigns/campaign-document-source.ts";
import { CampaignDocumentsCard } from "#renderer/campaigns/campaign-documents-card.tsx";
import { ChatUsageCard } from "#renderer/chats/chat-usage-card.tsx";
import { type ChatUsage, getContextTokens } from "#renderer/chats/chat-usage.ts";
import { ContextCard } from "#renderer/chats/context-card.tsx";
import type { LiveChatStatistics } from "#renderer/statistics/chat-statistics.ts";
import { StatisticsCard } from "#renderer/statistics/statistics-card.tsx";
import { useStore } from "#renderer/store.ts";

interface Props {
  campaignId: string;
  documentSource: CampaignDocumentSource;
  messages: readonly ChatMessage[];
  usage: ChatUsage;
  statistics: LiveChatStatistics;
  contextLimit: number | undefined;
}

export function CampaignDetails({
  campaignId,
  documentSource,
  messages,
  usage,
  statistics,
  contextLimit,
}: Props) {
  const recorded = useStore(usage) ?? [];
  const streaming = messages.findLast(({ status }) => status === "streaming");
  const replies = recorded.filter(({ messageId }) => messageId !== streaming?.id);

  return (
    <>
      <CampaignCoverCard campaignId={campaignId} />
      <CampaignDocumentsCard source={documentSource} />
      <ChatUsageCard replies={replies} />
      <ContextCard tokens={getContextTokens(messages, replies)} limit={contextLimit} />
      <StatisticsCard campaignId={campaignId} statistics={statistics} />
    </>
  );
}
