import { Context, Layer } from "effect";
import { defaultTurnedOffProviders, TurnedOffProviders } from "#bridge/chats.ts";
import { makeSettingsFile, type SettingsFile } from "#main/storage/settings-file.ts";

export class TurnedOffProvidersStore extends Context.Service<
  TurnedOffProvidersStore,
  SettingsFile<TurnedOffProviders>
>()("@jaquelene/desktop/TurnedOffProvidersStore") {
  static readonly layer = Layer.effect(TurnedOffProvidersStore)(
    makeSettingsFile(
      "turned-off-providers.json",
      TurnedOffProviders,
      defaultTurnedOffProviders,
      "provider settings",
    ),
  );
}
