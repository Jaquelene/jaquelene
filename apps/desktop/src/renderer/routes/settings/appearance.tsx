import { Item } from "@jaquelene/ui/item";
import { Switch } from "@jaquelene/ui/switch";
import { createFileRoute } from "@tanstack/react-router";
import { pointerCursors } from "#renderer/preferences/pointer-cursors.ts";
import { usePreference } from "#renderer/preferences/preference.ts";
import { ThemeItem } from "#renderer/settings/theme-item.tsx";

export const Route = createFileRoute("/settings/appearance")({
  staticData: { title: "Appearance" },
  component: Appearance,
});

function Appearance() {
  const [enabled, setEnabled] = usePreference(pointerCursors);

  return (
    <Item.Group>
      <ThemeItem />
      <Item.Root>
        <Item.Content>
          <Item.Label>Use pointer cursors</Item.Label>
          <Item.Description>
            Show a hand cursor over anything you can click, not just links
          </Item.Description>
        </Item.Content>
        <Item.Control>
          <Switch checked={enabled} onCheckedChange={setEnabled} />
        </Item.Control>
      </Item.Root>
    </Item.Group>
  );
}
