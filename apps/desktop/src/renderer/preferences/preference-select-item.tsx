import { Item } from "@jaquelene/ui/item";
import {
  PreferenceSelect,
  type PreferenceSelectProps,
} from "#renderer/preferences/preference-select.tsx";

interface Props<Value extends string> extends PreferenceSelectProps<Value> {
  description: string;
}

export function PreferenceSelectItem<Value extends string>({
  description,
  ...select
}: Props<Value>) {
  return (
    <Item.Root>
      <Item.Content>
        <Item.Label nativeLabel={false} render={<div />}>
          {select.label}
        </Item.Label>
        <Item.Description>{description}</Item.Description>
      </Item.Content>
      <Item.Control>
        <PreferenceSelect {...select} />
      </Item.Control>
    </Item.Root>
  );
}
