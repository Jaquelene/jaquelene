import { Context, Layer } from "effect";
import { CompactionSettings, defaultCompactionSettings } from "#bridge/compaction.ts";
import { type ChatKindSettings, makeChatKindSettings } from "#main/chats/chat-kind-settings.ts";

export class CompactionSettingsStore extends Context.Service<
  CompactionSettingsStore,
  ChatKindSettings<CompactionSettings>
>()("@jaquelene/desktop/CompactionSettingsStore") {
  static readonly layer = Layer.effect(CompactionSettingsStore)(
    makeChatKindSettings(
      "compaction.json",
      CompactionSettings,
      defaultCompactionSettings,
      "compaction settings",
    ),
  );
}
