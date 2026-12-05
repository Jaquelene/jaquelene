import { useState } from "react";
import { createLiveValue } from "#renderer/backend/live-value.ts";
import {
  CampaignKnowledgeDetails,
  CampaignKnowledgeSummary,
} from "#renderer/campaigns/campaign-knowledge-panel.tsx";
import {
  CampaignNarratorDetails,
  CampaignNarratorSummary,
} from "#renderer/campaigns/campaign-narrator-panel.tsx";
import {
  CampaignSettingsDialog,
  CampaignSettingsSummary,
} from "#renderer/campaigns/campaign-settings-dialog.tsx";
import type { LiveChatKnowledge } from "#renderer/chats/chat-knowledge.ts";
import { ChatCostSummary, ChatUsageDetails } from "#renderer/chats/chat-usage-panel.tsx";
import type { ChatUsage, LiveContextTokens } from "#renderer/chats/chat-usage.ts";
import { ContextDetails, ContextSummary } from "#renderer/chats/context-panel.tsx";
import { CompactionsDetails, CompactionsSummary } from "#renderer/compaction/compactions-panel.tsx";
import type { CampaignScope } from "#renderer/settings/settings-scope.tsx";
import { PanelStack } from "#renderer/side-panel/panel-stack.tsx";
import type { LiveChatStatistics } from "#renderer/statistics/chat-statistics.ts";
import { StatisticsDetails, TimePlayedSummary } from "#renderer/statistics/statistics-panel.tsx";
import { useStore } from "#renderer/store.ts";

interface Props {
  campaignId: string;
  scope: CampaignScope;
  knowledge: LiveChatKnowledge;
  usage: ChatUsage;
  contextTokens: LiveContextTokens;
  statistics: LiveChatStatistics;
  contextLimit: number | undefined;
}

export function CampaignDetails({
  campaignId,
  scope,
  knowledge,
  usage,
  contextTokens,
  statistics,
  contextLimit,
}: Props) {
  const usageRecords = useStore(usage) ?? [];
  const context = { tokens: useStore(contextTokens) ?? undefined, limit: contextLimit };
  const [liveCompactions] = useState(() =>
    createLiveValue((backend) => backend.WatchCompactions({ chatId: campaignId })),
  );
  const compactions = useStore(liveCompactions) ?? [];
  const [narratorId] = useState(() =>
    createLiveValue((backend) => backend.WatchCampaignNarrator({ chatId: campaignId })),
  );
  const narrator = { campaignId, narratorId };
  const [isSettingsOpen, setSettingsOpen] = useState(false);

  return (
    <>
      <PanelStack
        sections={[
          {
            id: "stats",
            title: "Stats",
            rows: [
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
            ],
          },
          {
            id: "story",
            title: "Story",
            rows: [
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
                summary: <CampaignKnowledgeSummary knowledge={knowledge} />,
                title: "Knowledge",
                content: <CampaignKnowledgeDetails knowledge={knowledge} />,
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
              },
            ],
          },
          {
            id: "settings",
            rows: [
              {
                id: "settings",
                label: "Settings",
                summary: <CampaignSettingsSummary scope={scope} />,
                onSelect: () => setSettingsOpen(true),
              },
            ],
          },
        ]}
      />
      <CampaignSettingsDialog open={isSettingsOpen} onOpenChange={setSettingsOpen} />
    </>
  );
}
