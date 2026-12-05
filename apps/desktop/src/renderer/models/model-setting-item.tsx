import type { Setting } from "@jaquelene/settings";
import type { ModelChoice, Provider } from "#bridge/providers.ts";
import { findOption } from "#renderer/models/model-choice.ts";
import { ModelPicker } from "#renderer/models/model-picker.tsx";
import { SettingItem } from "#renderer/settings/setting-item.tsx";

interface Props {
  setting: Setting<ModelChoice | null>;
  providers: readonly Provider[];
  label: string;
  description: string;
  automaticDescription: string;
  choosesEffort?: boolean;
}

export function ModelSettingItem({
  setting,
  providers,
  label,
  description,
  automaticDescription,
  choosesEffort = true,
}: Props) {
  const optionOf = (choice: ModelChoice | null) =>
    choice ? findOption(providers, choice) : undefined;

  return (
    <SettingItem
      setting={setting}
      label={label}
      description={description}
      format={(choice) => optionOf(choice)?.model.name ?? "Automatic"}
    >
      {({ value, set }) => (
        <ModelPicker
          modelSelection={{
            providers,
            selected: optionOf(value),
            choose: (choice) => set(choosesEffort ? choice : { ...choice, effort: null }),
          }}
          automatic={{ description: automaticDescription, choose: () => set(null) }}
          choosesEffort={choosesEffort}
        />
      )}
    </SettingItem>
  );
}
