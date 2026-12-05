import type { Setting } from "@jaquelene/settings";
import { Item } from "@jaquelene/ui/item";
import { useState } from "react";
import type { ModelChoice, Provider } from "#bridge/providers.ts";
import { findOption } from "#renderer/models/model-choice.ts";
import { ModelPicker } from "#renderer/models/model-picker.tsx";
import { ChoiceSelect } from "#renderer/preferences/choice-select.tsx";
import { SettingItem } from "#renderer/settings/setting-item.tsx";
import { useSetting } from "#renderer/settings/settings-scope.tsx";

type Mode = "automatic" | "manual";

const modes: readonly Mode[] = ["automatic", "manual"];
const modeLabels: Record<Mode, string> = { automatic: "Automatic", manual: "Manual" };
const modeLabel = "Model choice";

interface Props {
  setting: Setting<ModelChoice | null>;
  providers: readonly Provider[];
  automaticDescription: string;
  modelDescription: string;
  choosesEffort?: boolean;
}

export function ModelSettingItems({
  setting,
  providers,
  automaticDescription,
  modelDescription,
  choosesEffort = true,
}: Props) {
  const { value, set } = useSetting(setting);
  const [isPicking, setIsPicking] = useState(false);
  const mode: Mode = value !== null || isPicking ? "manual" : "automatic";
  const optionOf = (choice: ModelChoice | null) =>
    choice ? findOption(providers, choice) : undefined;

  function chooseMode(next: Mode) {
    setIsPicking(next === "manual");
    if (next === "automatic") set(null);
  }

  function chooseModel(choice: ModelChoice) {
    setIsPicking(false);
    set(choosesEffort ? choice : { ...choice, effort: null });
  }

  return (
    <>
      <SettingItem
        setting={setting}
        label={modeLabel}
        description={automaticDescription}
        format={(choice) => optionOf(choice)?.model.name ?? modeLabels.automatic}
      >
        {() => (
          <ChoiceSelect
            label={modeLabel}
            value={mode}
            options={modes}
            getLabel={(option) => modeLabels[option]}
            onChange={chooseMode}
          />
        )}
      </SettingItem>
      <Item.RevealItems open={mode === "manual"}>
        <Item.Root>
          <Item.Content>
            <Item.Label render={<div />}>Model</Item.Label>
            <Item.Description>{modelDescription}</Item.Description>
          </Item.Content>
          <Item.Control>
            <ModelPicker
              modelSelection={{ providers, selected: optionOf(value), choose: chooseModel }}
              choosesEffort={choosesEffort}
            />
          </Item.Control>
        </Item.Root>
      </Item.RevealItems>
    </>
  );
}
