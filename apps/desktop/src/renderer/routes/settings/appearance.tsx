import { Item } from "@jaquelene/ui/item";
import { createFileRoute } from "@tanstack/react-router";
import { InterfaceSize } from "#bridge/display.ts";
import { interfaceSize } from "#renderer/preferences/interface-size.ts";
import { pointerCursors } from "#renderer/preferences/pointer-cursors.ts";
import { PreferenceSelectItem } from "#renderer/preferences/preference-select-item.tsx";
import { PreferenceSwitchItem } from "#renderer/preferences/preference-switch-item.tsx";
import { ThemeItem } from "#renderer/theme/theme-item.tsx";

export const Route = createFileRoute("/settings/appearance")({
  staticData: { title: "Appearance" },
  component: Appearance,
});

function Appearance() {
  return (
    <Item.Group>
      <ThemeItem />
      <PreferenceSelectItem
        preference={interfaceSize}
        label="Size"
        description="Adjust the size of everything in the app"
        options={InterfaceSize.literals}
        getLabel={(size) => `${size}%`}
      />
      <PreferenceSwitchItem
        preference={pointerCursors}
        label="Use pointer cursors"
        description="Show a hand cursor over anything you can click"
      />
    </Item.Group>
  );
}
