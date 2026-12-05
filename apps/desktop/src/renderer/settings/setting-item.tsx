import Undo02Icon from "@hugeicons-pro/core-stroke-rounded/Undo02Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import type { Setting } from "@jaquelene/settings";
import { Item } from "@jaquelene/ui/item";
import { Switch } from "@jaquelene/ui/switch";
import { Tooltip } from "@jaquelene/ui/tooltip";
import type { ReactNode } from "react";
import { ChoiceSelect, type ChoiceSelectProps } from "#renderer/preferences/choice-select.tsx";
import { type SettingHandle, useSetting } from "#renderer/settings/settings-scope.tsx";

interface ItemProps<Value> {
  setting: Setting<Value>;
  label: string;
  description: string;
  format: (value: Value) => string;
  labelsControl?: boolean;
  children: (handle: SettingHandle<Value>) => ReactNode;
}

export function SettingItem<Value>({
  setting,
  label,
  description,
  format,
  labelsControl = false,
  children,
}: ItemProps<Value>) {
  const handle = useSetting(setting);
  const { overridden } = handle;

  return (
    <Item.Root>
      <Item.Content>
        <div className="flex items-center gap-2">
          <Item.Label nativeLabel={labelsControl} render={labelsControl ? undefined : <div />}>
            {label}
          </Item.Label>
          {overridden && (
            <Tooltip.Root>
              <Tooltip.Trigger
                onClick={overridden.reset}
                className="interactive inline-flex h-5 items-center gap-1 rounded-md bg-accent/15 px-1.5 text-xs font-medium text-accent [&_svg]:size-3"
              >
                Overridden
                <HugeiconsIcon icon={Undo02Icon} />
              </Tooltip.Trigger>
              <Tooltip.Content>Reset to default ({format(overridden.inherited)})</Tooltip.Content>
            </Tooltip.Root>
          )}
        </div>
        <Item.Description>{description}</Item.Description>
      </Item.Content>
      <Item.Control>{children(handle)}</Item.Control>
    </Item.Root>
  );
}

function onOff(isOn: boolean) {
  return isOn ? "On" : "Off";
}

interface SwitchProps {
  setting: Setting<boolean>;
  label: string;
  description: string;
  children?: ReactNode;
}

export function SettingSwitch({ setting, label, description, children }: SwitchProps) {
  return (
    <SettingItem
      setting={setting}
      label={label}
      description={description}
      format={onOff}
      labelsControl
    >
      {({ value, set }) => (
        <>
          {children}
          <Switch checked={value} onCheckedChange={set} />
        </>
      )}
    </SettingItem>
  );
}

type SelectProps<Value extends string> = Omit<ChoiceSelectProps<Value>, "value" | "onChange"> & {
  setting: Setting<Value>;
  description: string;
};

export function SettingSelect<Value extends string>({
  setting,
  description,
  ...select
}: SelectProps<Value>) {
  return (
    <SettingItem
      setting={setting}
      label={select.label}
      description={description}
      format={select.getLabel}
    >
      {({ value, set }) => <ChoiceSelect value={value} onChange={set} {...select} />}
    </SettingItem>
  );
}
