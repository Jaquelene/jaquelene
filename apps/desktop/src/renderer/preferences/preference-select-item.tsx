import { Item } from "@jaquelene/ui/item";
import type { ReactNode } from "react";
import {
  PreferenceSelect,
  type PreferenceSelectProps,
} from "#renderer/preferences/preference-select.tsx";

interface Props<Value extends string> extends PreferenceSelectProps<Value> {
  description: string;
  note?: ReactNode;
}

export function PreferenceSelectItem<Value extends string>({
  description,
  note,
  ...select
}: Props<Value>) {
  return (
    <Item.Root>
      <Item.Content>
        <Item.Label nativeLabel={false} render={<div />}>
          {select.label}
        </Item.Label>
        <Item.Description>{description}</Item.Description>
        {note}
      </Item.Content>
      <Item.Control>
        <PreferenceSelect {...select} />
      </Item.Control>
    </Item.Root>
  );
}
