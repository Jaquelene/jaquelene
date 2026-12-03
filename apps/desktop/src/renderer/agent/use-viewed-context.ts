import type { AgentContext } from "#bridge/agent.ts";
import { getDocumentName } from "#bridge/documents.ts";
import { campaigns } from "#renderer/campaigns/campaigns.ts";
import { useOpenCampaignId } from "#renderer/campaigns/use-open-campaign-id.ts";
import { documents } from "#renderer/documents/documents.ts";
import { useOpenDocumentId } from "#renderer/documents/use-open-document-id.ts";
import { useStore } from "#renderer/store.ts";

export interface ViewedContext {
  readonly key: string;
  readonly context: AgentContext;
  readonly name: string;
}

export function useViewedContext(): ViewedContext | undefined {
  const documentId = useOpenDocumentId();
  const campaignId = useOpenCampaignId();
  const document = useStore(documents)?.find(({ id }) => id === documentId);
  const campaign = useStore(campaigns)?.find(({ id }) => id === campaignId);

  if (document) {
    const context = { _tag: "Document", id: document.id } as const;
    return { key: `document:${document.id}`, context, name: getDocumentName(document) };
  }
  if (campaign) {
    const context = { _tag: "Campaign", id: campaign.id } as const;
    return { key: `campaign:${campaign.id}`, context, name: campaign.title };
  }
  return undefined;
}
