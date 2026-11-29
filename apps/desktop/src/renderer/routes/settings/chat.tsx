import { Item } from "@jaquelene/ui/item";
import { createFileRoute } from "@tanstack/react-router";
import { showThinking } from "#renderer/chats/show-thinking.ts";
import { PreferenceSwitchItem } from "#renderer/preferences/preference-switch-item.tsx";

export const Route = createFileRoute("/settings/chat")({
  staticData: { title: "Chat" },
  component: Chat,
});

function Chat() {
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
