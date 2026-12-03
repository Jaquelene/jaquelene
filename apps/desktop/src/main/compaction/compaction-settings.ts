import { Context, Layer } from "effect";
import { CompactionSettings, defaultCompactionSettings } from "#bridge/compaction.ts";
import { makeSettingsFile, type SettingsFile } from "#main/storage/settings-file.ts";

export class CompactionSettingsStore extends Context.Service<
  CompactionSettingsStore,
  SettingsFile<CompactionSettings>
>()("@jaquelene/desktop/CompactionSettingsStore") {
  static readonly layer = Layer.effect(CompactionSettingsStore)(
    makeSettingsFile(
      "compaction.json",
      CompactionSettings,
      defaultCompactionSettings,
      "compaction settings",
    ),
  );
}
