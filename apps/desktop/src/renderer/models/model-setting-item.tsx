import Cancel01Icon from "@hugeicons-pro/core-stroke-rounded/Cancel01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import type { Setting } from "@jaquelene/settings";
import { IconButton } from "@jaquelene/ui/icon-button";
import type { ModelChoice, Provider } from "#bridge/providers.ts";
import { findOption } from "#renderer/models/model-choice.ts";
import { ModelPicker } from "#renderer/models/model-picker.tsx";
import { SettingItem } from "#renderer/settings/setting-item.tsx";

const chatsOwnModel = "Chat’s own model";

interface Props {
  setting: Setting<ModelChoice | null>;
  providers: readonly Provider[];
  description: string;
}

export function ModelSettingItem({ setting, providers, description }: Props) {
  const optionOf = (choice: ModelChoice | null) =>
    choice ? findOption(providers, choice) : undefined;

  return (
    <SettingItem
      setting={setting}
      label="Model"
      description={description}
      format={(choice) => optionOf(choice)?.model.name ?? chatsOwnModel}
    >
      {({ value, set }) => {
        const selected = optionOf(value);
        return (
          <>
            <ModelPicker
              modelSelection={{ providers, selected, choose: set }}
              emptyLabel={chatsOwnModel}
            />
            {selected && (
              <IconButton aria-label="Use the chat’s own model" onClick={() => set(null)}>
                <HugeiconsIcon icon={Cancel01Icon} />
              </IconButton>
            )}
          </>
        );
      }}
    </SettingItem>
  );
}
