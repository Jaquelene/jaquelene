import type { CampaignDocumentSummary } from "#bridge/campaigns.ts";
import { createLiveValue, type LiveValue } from "#renderer/backend/live-value.ts";

const summaries = new Map<string, LiveValue<readonly CampaignDocumentSummary[]>>();

export function getCampaignDocuments(chatId: string) {
  const existing = summaries.get(chatId);
  if (existing) return existing;
  const summary = createLiveValue((backend) => backend.WatchCampaignDocuments({ chatId }));
  summaries.set(chatId, summary);
  return summary;
}
