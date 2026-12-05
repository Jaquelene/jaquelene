import ArrowDown01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowDown01Icon";
import Tick02Icon from "@hugeicons-pro/core-stroke-rounded/Tick02Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Select } from "@jaquelene/ui/select";
import type { ReactNode } from "react";

export interface ChoiceSelectProps<Value extends string> {
  value: Value;
  onChange: (value: Value) => void;
  label: string;
  options: readonly Value[];
  getLabel: (option: Value) => string;
  renderPreview?: (option: Value) => ReactNode;
}

export function ChoiceSelect<Value extends string>({
  value,
  onChange,
  label,
  options,
  getLabel,
  renderPreview,
}: ChoiceSelectProps<Value>) {
  function renderOption(option: Value) {
    return (
      <>
        {renderPreview?.(option)}
        {getLabel(option)}
      </>
    );
  }

  return (
    <Select.Root value={value} onValueChange={(next) => next !== null && onChange(next)}>
      <Select.Trigger aria-label={label} className={renderPreview && "pl-1"}>
        <Select.Value>{renderOption(value)}</Select.Value>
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
  );
}
