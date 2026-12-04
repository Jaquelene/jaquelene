import { Context, Effect, Layer } from "effect";
import { byChatKind, type ChatKind } from "#bridge/chats.ts";
import { CompactionSettings, defaultCompactionSettings } from "#bridge/compaction.ts";
import { makeSettingsFile, type SettingsFile } from "#main/storage/settings-file.ts";

export class CompactionSettingsStore extends Context.Service<
  CompactionSettingsStore,
  Readonly<Record<ChatKind, SettingsFile<CompactionSettings>>>
>()("@jaquelene/desktop/CompactionSettingsStore") {
  static readonly layer = Layer.effect(CompactionSettingsStore)(
    Effect.all(
      byChatKind((kind) =>
        makeSettingsFile(
          `${kind}-compaction.json`,
          CompactionSettings,
          defaultCompactionSettings,
          `${kind} compaction settings`,
        ),
      ),
    ),
  );
}
