import { Item } from "@jaquelene/ui/item";
import { Switch } from "@jaquelene/ui/switch";
import type { ReactNode } from "react";
import { usePreference } from "#renderer/preferences/preference.ts";
import type { Store } from "#renderer/store.ts";

interface Props {
  preference: Store<boolean>;
  label: string;
  description: string;
  note?: ReactNode;
}

export function PreferenceSwitchItem({ preference, label, description, note }: Props) {
  const [enabled, setEnabled] = usePreference(preference);

  return (
    <Item.Root>
      <Item.Content>
        <Item.Label>{label}</Item.Label>
        <Item.Description>{description}</Item.Description>
        {note}
      </Item.Content>
      <Item.Control>
        <Switch checked={enabled} onCheckedChange={setEnabled} />
      </Item.Control>
    </Item.Root>
  );
}
