import { callBackend } from "#renderer/backend/client.ts";
import { createLiveValue } from "#renderer/backend/live-value.ts";
import type { DocumentSource } from "#renderer/documents/document-source.ts";

export function createCampaignDocumentSource(chatId: string): DocumentSource {
  return {
    key: `campaign:${chatId}`,
    summaries: createLiveValue((backend) => backend.WatchCampaignDocuments({ chatId })),
    get: (id, signal) =>
      callBackend((backend) => backend.GetCampaignDocument({ chatId, id }), signal),
    save: (document) =>
      callBackend((backend) => backend.SaveCampaignDocument({ chatId, ...document })),
  };
}
