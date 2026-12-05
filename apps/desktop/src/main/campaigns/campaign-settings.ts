import { Context, Layer } from "effect";
import { CampaignSettings, defaultCampaignSettings } from "#bridge/campaigns.ts";
import { makeSettingsFile, type SettingsFile } from "#main/storage/settings-file.ts";

export class CampaignSettingsStore extends Context.Service<
  CampaignSettingsStore,
  SettingsFile<CampaignSettings>
>()("@jaquelene/desktop/CampaignSettingsStore") {
  static readonly layer = Layer.effect(CampaignSettingsStore)(
    makeSettingsFile(
      "campaign-settings.json",
      CampaignSettings,
      defaultCampaignSettings,
      "campaign settings",
    ),
  );
}
