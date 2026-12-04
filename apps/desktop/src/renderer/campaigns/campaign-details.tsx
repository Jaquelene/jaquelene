import { useState } from "react";
import type { ChatMessage, KnowledgeSnapshot } from "#bridge/chats.ts";
import { createLiveValue } from "#renderer/backend/live-value.ts";
import {
  CampaignCoverDetails,
  CampaignCoverSummary,
} from "#renderer/campaigns/campaign-cover-panel.tsx";
import {
  CampaignKnowledgeDetails,
  CampaignKnowledgeSummary,
} from "#renderer/campaigns/campaign-knowledge-panel.tsx";
import {
  CampaignNarratorDetails,
  CampaignNarratorSummary,
} from "#renderer/campaigns/campaign-narrator-panel.tsx";
import { ChatCostSummary, ChatUsageDetails } from "#renderer/chats/chat-usage-panel.tsx";
import { type ChatUsage, getContextTokens } from "#renderer/chats/chat-usage.ts";
import { ContextDetails, ContextSummary } from "#renderer/chats/context-panel.tsx";
import {
  CompactionsDetails,
  CompactionsSummary,
  useThreadCompactions,
} from "#renderer/compaction/compactions-panel.tsx";
import { PanelStack } from "#renderer/side-panel/panel-stack.tsx";
import type { LiveChatStatistics } from "#renderer/statistics/chat-statistics.ts";
import { StatisticsDetails, TimePlayedSummary } from "#renderer/statistics/statistics-panel.tsx";
import { useStore } from "#renderer/store.ts";

interface Props {
  campaignId: string;
  pendingKnowledge: readonly KnowledgeSnapshot[];
  messages: readonly ChatMessage[];
  usage: ChatUsage;
  statistics: LiveChatStatistics;
  contextLimit: number | undefined;
}

export function CampaignDetails({
  campaignId,
  pendingKnowledge,
  messages,
  usage,
  statistics,
  contextLimit,
}: Props) {
  const usageRecords = useStore(usage) ?? [];
  const context = { tokens: getContextTokens(messages, usageRecords), limit: contextLimit };
  const [liveCompactions] = useState(() =>
    createLiveValue((backend) => backend.WatchCompactions({ chatId: campaignId })),
  );
  const compactions = useThreadCompactions(liveCompactions, messages);
  const [narratorId] = useState(() =>
    createLiveValue((backend) => backend.WatchCampaignNarrator({ chatId: campaignId })),
  );
  const narrator = { campaignId, narratorId };

  return (
    <PanelStack
      pages={[
        {
          id: "context",
          label: "Context",
          summary: <ContextSummary {...context} />,
          title: "Context",
          content: <ContextDetails {...context} />,
        },
        {
          id: "usage",
          label: "Cost",
          summary: <ChatCostSummary records={usageRecords} />,
          title: "Usage",
          content: <ChatUsageDetails records={usageRecords} />,
        },
        {
          id: "statistics",
          label: "Time played",
          summary: <TimePlayedSummary statistics={statistics} />,
          title: "Statistics",
          content: <StatisticsDetails campaignId={campaignId} statistics={statistics} />,
        },
        {
          id: "cover",
          label: "Cover",
          summary: <CampaignCoverSummary campaignId={campaignId} />,
          title: "Cover",
          content: <CampaignCoverDetails campaignId={campaignId} />,
          separated: true,
        },
        {
          id: "narrator",
          label: "Narrator",
          summary: <CampaignNarratorSummary {...narrator} />,
          title: "Narrator",
          content: <CampaignNarratorDetails {...narrator} />,
        },
        {
          id: "knowledge",
          label: "Knowledge",
          summary: (
            <CampaignKnowledgeSummary messages={messages} pendingKnowledge={pendingKnowledge} />
          ),
          title: "Knowledge",
          content: (
            <CampaignKnowledgeDetails messages={messages} pendingKnowledge={pendingKnowledge} />
          ),
        },
        {
          id: "compactions",
          label: "Compactions",
          summary: <CompactionsSummary compactions={compactions} />,
          title: "Compactions",
          content: (
            <CompactionsDetails
              chatId={campaignId}
              compactions={compactions}
              usageRecords={usageRecords}
            />
          ),
          separated: true,
        },
      ]}
    />
  );
}
