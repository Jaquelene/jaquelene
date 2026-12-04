import { Context, Layer } from "effect";
import { defaultRecallSettings, RecallSettings } from "#bridge/recall.ts";
import { type ChatKindSettings, makeChatKindSettings } from "#main/chats/chat-kind-settings.ts";

export class RecallSettingsStore extends Context.Service<
  RecallSettingsStore,
  ChatKindSettings<RecallSettings>
>()("@jaquelene/desktop/RecallSettingsStore") {
  static readonly layer = Layer.effect(RecallSettingsStore)(
    makeChatKindSettings("recall.json", RecallSettings, defaultRecallSettings, "recall settings"),
  );
}
