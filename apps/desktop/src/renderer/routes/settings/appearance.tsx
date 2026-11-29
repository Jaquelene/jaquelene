import { Item } from "@jaquelene/ui/item";
import { createFileRoute } from "@tanstack/react-router";
import { ChatTextStyleSettings } from "#renderer/chats/text-style-settings.tsx";
import { pointerCursors } from "#renderer/preferences/pointer-cursors.ts";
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
    <div className="grid gap-6">
      <Item.Group>
        <ThemeItem />
        <PreferenceSwitchItem
          preference={pointerCursors}
          label="Use pointer cursors"
          description="Show a hand cursor over anything you can click"
        />
      </Item.Group>
      <ChatTextStyleSettings />
    </div>
  );
}
