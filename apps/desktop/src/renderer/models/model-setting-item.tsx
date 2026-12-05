import type { Setting } from "@jaquelene/settings";
import type { ModelChoice, Provider } from "#bridge/providers.ts";
import { findOption } from "#renderer/models/model-choice.ts";
import { ModelPicker } from "#renderer/models/model-picker.tsx";
import { SettingItem } from "#renderer/settings/setting-item.tsx";

const chatsOwnModel = "Chat’s own model";

interface Props {
  setting: Setting<ModelChoice | null>;
  providers: readonly Provider[];
  description: string;
  choosesEffort?: boolean;
}

export function ModelSettingItem({ setting, providers, description, choosesEffort = true }: Props) {
  const optionOf = (choice: ModelChoice | null) =>
    choice ? findOption(providers, choice) : undefined;

  return (
    <SettingItem
      setting={setting}
      label="Model"
      description={description}
      format={(choice) => optionOf(choice)?.model.name ?? chatsOwnModel}
    >
      {({ value, set }) => (
        <ModelPicker
          modelSelection={{
            providers,
            selected: optionOf(value),
            choose: (choice) => set(choosesEffort ? choice : { ...choice, effort: null }),
          }}
          emptyLabel={chatsOwnModel}
          choosesEffort={choosesEffort}
        />
      )}
    </SettingItem>
  );
}
