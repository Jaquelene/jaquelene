import { Item } from "@jaquelene/ui/item";
import { showThinking } from "#renderer/chats/show-thinking.ts";
import { PreferenceSwitchItem } from "#renderer/preferences/preference-switch-item.tsx";

export function ChatSettings() {
  return (
    <Item.Group>
      <PreferenceSwitchItem
        preference={showThinking}
        label="Show thinking"
        description="See how the model worked out its reply"
      />
    </Item.Group>
  );
}
