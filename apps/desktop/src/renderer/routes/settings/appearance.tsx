import { Item } from "@jaquelene/ui/item";
import { createFileRoute } from "@tanstack/react-router";
import { pointerCursors } from "#renderer/preferences/pointer-cursors.ts";
import { PreferenceSwitchItem } from "#renderer/preferences/preference-switch-item.tsx";
import { ThemeItem } from "#renderer/settings/theme-item.tsx";

export const Route = createFileRoute("/settings/appearance")({
  staticData: { title: "Appearance" },
  component: Appearance,
});

function Appearance() {
  return (
    <Item.Group>
      <ThemeItem />
      <PreferenceSwitchItem
        preference={pointerCursors}
        label="Use pointer cursors"
        description="Show a hand cursor over anything you can click"
      />
    </Item.Group>
  );
}
