import ArrowDown01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowDown01Icon";
import Tick02Icon from "@hugeicons-pro/core-stroke-rounded/Tick02Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Item } from "@jaquelene/ui/item";
import { Select } from "@jaquelene/ui/select";
import type { ReactNode } from "react";
import { usePreference } from "#renderer/preferences/preference.ts";
import type { Store } from "#renderer/store.ts";

interface Props<Value extends string> {
  preference: Store<Value>;
  label: string;
  description: string;
  options: readonly Value[];
  getLabel: (option: Value) => string;
  renderPreview?: (option: Value) => ReactNode;
}

export function PreferenceSelectItem<Value extends string>({
  preference,
  label,
  description,
  options,
  getLabel,
  renderPreview,
}: Props<Value>) {
  const [selected, setSelected] = usePreference(preference);

  function renderOption(option: Value) {
    return (
      <>
        {renderPreview?.(option)}
        {getLabel(option)}
      </>
    );
  }

  return (
    <Item.Root>
      <Item.Content>
        <Item.Label nativeLabel={false} render={<div />}>
          {label}
        </Item.Label>
        <Item.Description>{description}</Item.Description>
      </Item.Content>
      <Item.Control>
        <Select.Root
          value={selected}
          onValueChange={(value) => value !== null && setSelected(value)}
        >
          <Select.Trigger className={renderPreview && "pl-1"}>
            <Select.Value>{renderOption(selected)}</Select.Value>
            <Select.Icon>
              <HugeiconsIcon icon={ArrowDown01Icon} />
            </Select.Icon>
          </Select.Trigger>
          <Select.Content>
            {options.map((option) => (
              <Select.Item key={option} value={option} label={getLabel(option)}>
                <Select.ItemText>{renderOption(option)}</Select.ItemText>
                <Select.ItemIndicator>
                  <HugeiconsIcon icon={Tick02Icon} />
                </Select.ItemIndicator>
              </Select.Item>
            ))}
          </Select.Content>
        </Select.Root>
      </Item.Control>
    </Item.Root>
  );
}
