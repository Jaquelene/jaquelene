import { Context, Layer } from "effect";
import { defaultRecallSettings, RecallSettings } from "#bridge/recall.ts";
import { makeSettingsFile, type SettingsFile } from "#main/storage/settings-file.ts";

export class RecallSettingsStore extends Context.Service<
  RecallSettingsStore,
  SettingsFile<RecallSettings>
>()("@jaquelene/desktop/RecallSettingsStore") {
  static readonly layer = Layer.effect(RecallSettingsStore)(
    makeSettingsFile(
      "campaign-recall.json",
      RecallSettings,
      defaultRecallSettings,
      "campaign recall settings",
    ),
  );
}
