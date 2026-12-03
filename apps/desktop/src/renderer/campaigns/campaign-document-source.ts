import type { CampaignDocumentSummary } from "#bridge/campaigns.ts";
import { callBackend } from "#renderer/backend/client.ts";
import { createLiveValues, type LiveValue } from "#renderer/backend/live-value.ts";
import type { DocumentSource } from "#renderer/documents/document-source.ts";
import { documentSourceKey } from "#renderer/documents/documents.ts";

export interface CampaignDocumentSource extends DocumentSource {
  readonly summaries: LiveValue<readonly CampaignDocumentSummary[]>;
}

export const getCampaignDocuments = createLiveValues(
  (chatId: string) => chatId,
  (backend, chatId) => backend.WatchCampaignDocuments({ chatId }),
);

export function createCampaignDocumentSource(chatId: string): CampaignDocumentSource {
  return {
    key: documentSourceKey(chatId),
    summaries: getCampaignDocuments(chatId),
    get: (id, signal) =>
      callBackend((backend) => backend.GetCampaignDocument({ chatId, id }), signal),
    save: (document) =>
      callBackend((backend) => backend.SaveCampaignDocument({ chatId, ...document })),
    agentContext: (id) => ({ _tag: "CampaignDocument", campaignId: chatId, id }),
    addFromLibrary: (id) => callBackend((backend) => backend.AddCampaignDocument({ chatId, id })),
  };
}
