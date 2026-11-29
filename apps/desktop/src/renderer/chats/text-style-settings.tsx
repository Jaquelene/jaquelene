import { Item } from "@jaquelene/ui/item";
import { ChatPreview } from "#renderer/chats/chat-preview.tsx";
import { ChatFont, chatFont, ChatTextSize, chatTextSize } from "#renderer/chats/text-style.ts";
import { PreferenceSelectItem } from "#renderer/preferences/preference-select-item.tsx";

const fontLabels: Record<ChatFont, string> = {
  sans: "Sans",
  serif: "Serif",
  mono: "Mono",
};

const textSizeLabels: Record<ChatTextSize, string> = {
  smaller: "Smaller",
  small: "Small",
  default: "Default",
  large: "Large",
  larger: "Larger",
};

export function ChatTextStyleSettings() {
  return (
    <Item.Section>
      <Item.SectionTitle>Chat</Item.SectionTitle>
      <Item.Group>
        <PreferenceSelectItem
          preference={chatFont}
          label="Font"
          description="Choose the typeface for messages and the composer"
          options={ChatFont.literals}
          getLabel={(font) => fontLabels[font]}
        />
        <PreferenceSelectItem
          preference={chatTextSize}
          label="Text size"
          description="Adjust the size of messages and the composer"
          options={ChatTextSize.literals}
          getLabel={(size) => textSizeLabels[size]}
        />
      </Item.Group>
      <ChatPreview />
    </Item.Section>
  );
}
