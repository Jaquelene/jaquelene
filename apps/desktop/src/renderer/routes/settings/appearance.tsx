import { Item } from "@jaquelene/ui/item";
import { createFileRoute } from "@tanstack/react-router";
import { ChatTextStyleSettings } from "#renderer/chats/text-style-settings.tsx";
import { InterfaceSize, interfaceSize } from "#renderer/preferences/interface-size.ts";
import { pointerCursors } from "#renderer/preferences/pointer-cursors.ts";
import { PreferenceSelectItem } from "#renderer/preferences/preference-select-item.tsx";
import { PreferenceSwitchItem } from "#renderer/preferences/preference-switch-item.tsx";
import { providers } from "#renderer/providers/providers.ts";
import { ThemeItem } from "#renderer/theme/theme-item.tsx";

export const Route = createFileRoute("/settings/appearance")({
  staticData: { title: "Appearance" },
  preload: false,
  loader: providers.load,
  component: Appearance,
});

function Appearance() {
  return (
    <Item.Sections>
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
      <ChatTextStyleSettings />
    </Item.Sections>
  );
}
