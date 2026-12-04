import { Context, Effect, Layer } from "effect";
import { byChatKind, type ChatKind } from "#bridge/chats.ts";
import { defaultRecallSettings, RecallSettings } from "#bridge/recall.ts";
import { makeSettingsFile, type SettingsFile } from "#main/storage/settings-file.ts";

export class RecallSettingsStore extends Context.Service<
  RecallSettingsStore,
  Readonly<Record<ChatKind, SettingsFile<RecallSettings>>>
>()("@jaquelene/desktop/RecallSettingsStore") {
  static readonly layer = Layer.effect(RecallSettingsStore)(
    Effect.all(
      byChatKind((kind) =>
        makeSettingsFile(
          `${kind}-recall.json`,
          RecallSettings,
          defaultRecallSettings,
          `${kind} recall settings`,
        ),
      ),
    ),
  );
}
