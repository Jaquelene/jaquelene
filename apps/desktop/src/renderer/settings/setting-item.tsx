import RefreshIcon from "@hugeicons-pro/core-stroke-rounded/RefreshIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import type { Setting } from "@jaquelene/settings";
import { IconButton } from "@jaquelene/ui/icon-button";
import { Item } from "@jaquelene/ui/item";
import { Switch } from "@jaquelene/ui/switch";
import type { ReactNode } from "react";
import { campaignOverrides } from "#bridge/settings.ts";
import { ChoiceSelect, type ChoiceSelectProps } from "#renderer/preferences/choice-select.tsx";
import { OverriddenIn } from "#renderer/settings/overridden-in.tsx";
import {
  type SettingHandle,
  useSetting,
  useSettingsScope,
} from "#renderer/settings/settings-scope.tsx";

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
  const showsOverriding =
    useSettingsScope().name === "global" && campaignOverrides.accepts(setting.key);
  const { overridden } = handle;

  return (
    <Item.Root>
      <Item.Content>
        <Item.Label
          nativeLabel={labelsControl}
          render={labelsControl ? undefined : <div />}
          className="flex items-center gap-1.5"
        >
          {overridden && <span className="size-1.5 shrink-0 rounded-full bg-accent" />}
          {label}
        </Item.Label>
        <Item.Description>{description}</Item.Description>
        {overridden && <p className="text-muted">Default: {format(overridden.inherited)}</p>}
        {showsOverriding && <OverriddenIn setting={setting} />}
      </Item.Content>
      <Item.Control>
        {overridden && (
          <IconButton aria-label={`Use the default for ${label}`} onClick={overridden.reset}>
            <HugeiconsIcon icon={RefreshIcon} />
          </IconButton>
        )}
        {children(handle)}
      </Item.Control>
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
