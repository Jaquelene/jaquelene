import { type CampaignSettings, defaultCampaignSettings } from "#bridge/campaigns.ts";
import { callBackend } from "#renderer/backend/client.ts";
import { createLiveValue } from "#renderer/backend/live-value.ts";
import { createSettingsFields } from "#renderer/preferences/settings-fields.ts";

const saved = createLiveValue((backend) => backend.WatchCampaignSettings());
const field = createSettingsFields(
  saved,
  defaultCampaignSettings,
  (settings: CampaignSettings) =>
    callBackend((backend) => backend.SetCampaignSettings({ settings })),
  "Couldn’t change campaign settings",
);

export const campaignSettings = {
  load: saved.load,
  readsLinkedDocuments: field("readsLinkedDocuments"),
};
