import type { KnowledgeDocumentSummary } from "#bridge/campaigns.ts";
import { callBackend } from "#renderer/backend/client.ts";
import { createLiveValues, type LiveValue } from "#renderer/backend/live-value.ts";
import type { DocumentSource } from "#renderer/documents/document-source.ts";
import { documentSourceKey } from "#renderer/documents/documents.ts";

export interface KnowledgeSource extends DocumentSource {
  readonly summaries: LiveValue<readonly KnowledgeDocumentSummary[]>;
}

export const getCampaignKnowledge = createLiveValues(
  (chatId: string) => chatId,
  (backend, chatId) => backend.WatchCampaignKnowledge({ chatId }),
);

export function createKnowledgeSource(chatId: string): KnowledgeSource {
  return {
    key: documentSourceKey(chatId),
    summaries: getCampaignKnowledge(chatId),
    get: (id, signal) =>
      callBackend((backend) => backend.GetKnowledgeDocument({ chatId, id }), signal),
    save: (document) =>
      callBackend((backend) => backend.SaveKnowledgeDocument({ chatId, ...document })),
    attachmentOf: (id) => ({ _tag: "KnowledgeDocument", campaignId: chatId, id }),
    addFromLibrary: (id) => callBackend((backend) => backend.AddKnowledgeDocument({ chatId, id })),
  };
}
