import Cancel01Icon from "@hugeicons-pro/core-stroke-rounded/Cancel01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { IconButton } from "@jaquelene/ui/icon-button";
import { Item } from "@jaquelene/ui/item";
import type { ModelChoice, Provider } from "#bridge/providers.ts";
import { findOption } from "#renderer/models/model-choice.ts";
import { ModelPicker } from "#renderer/models/model-picker.tsx";
import { usePreference } from "#renderer/preferences/preference.ts";
import type { Store } from "#renderer/store.ts";

interface Props {
  preference: Store<ModelChoice | null>;
  providers: readonly Provider[];
  label: string;
  description: string;
  emptyLabel: string;
}

export function ModelSettingItem({ preference, providers, label, description, emptyLabel }: Props) {
  const [model, setModel] = usePreference(preference);
  const selected = model ? findOption(providers, model) : undefined;

  return (
    <Item.Root>
      <Item.Content>
        <Item.Label nativeLabel={false} render={<div />}>
          {label}
        </Item.Label>
        <Item.Description>{description}</Item.Description>
      </Item.Content>
      <Item.Control>
        <ModelPicker
          modelSelection={{ providers, selected, choose: setModel }}
          emptyLabel={emptyLabel}
        />
        {selected && (
          <IconButton
            aria-label={`Use the ${emptyLabel.toLowerCase()}`}
            onClick={() => setModel(null)}
          >
            <HugeiconsIcon icon={Cancel01Icon} />
          </IconButton>
        )}
      </Item.Control>
    </Item.Root>
  );
}
