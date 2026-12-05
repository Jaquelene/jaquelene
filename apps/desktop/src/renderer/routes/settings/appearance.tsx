import { Item } from "@jaquelene/ui/item";
import { createFileRoute } from "@tanstack/react-router";
import { displaySettings, InterfaceSize } from "#bridge/display.ts";
import { SettingSelect, SettingSwitch } from "#renderer/settings/setting-item.tsx";
import { ThemeItem } from "#renderer/theme/theme-item.tsx";

export const Route = createFileRoute("/settings/appearance")({
  staticData: { title: "Appearance" },
  component: Appearance,
});

function Appearance() {
  return (
    <Item.Group>
      <ThemeItem />
      <SettingSelect
        setting={displaySettings.interfaceSize}
        label="Size"
        description="Adjust the size of everything in the app"
        options={InterfaceSize.literals}
        getLabel={(size) => `${size}%`}
      />
      <SettingSwitch
        setting={displaySettings.pointerCursors}
        label="Use pointer cursors"
        description="Show a hand cursor over anything you can click"
      />
    </Item.Group>
  );
}
