import { Item } from "@jaquelene/ui/item";
import { createFileRoute } from "@tanstack/react-router";
import { ChatFont, ChatTextSize, displaySettings } from "#bridge/display.ts";
import { AssistantPreview } from "#renderer/assistant/assistant-preview.tsx";
import { chatFontLabels, chatTextSizeLabels } from "#renderer/chats/chat-display.tsx";
import { ShowThinkingItem } from "#renderer/chats/show-thinking-item.tsx";
import { providers } from "#renderer/providers/providers.ts";
import { SettingSelect } from "#renderer/settings/setting-item.tsx";

export const Route = createFileRoute("/settings/assistant/display")({
  staticData: { title: "Assistant display" },
  loader: providers.load,
  component: AssistantDisplay,
});

function AssistantDisplay() {
  return (
    <Item.Sections>
      <Item.Group>
        <ShowThinkingItem setting={displaySettings.showThinking.assistant} />
      </Item.Group>
      <Item.Section>
        <Item.SectionTitle>Text</Item.SectionTitle>
        <Item.Group>
          <SettingSelect
            setting={displaySettings.assistantFont}
            label="Font"
            description="Choose the typeface for messages and the composer"
            options={ChatFont.literals}
            getLabel={(font) => chatFontLabels[font]}
          />
          <SettingSelect
            setting={displaySettings.assistantTextSize}
            label="Text size"
            description="Adjust the size of messages and the composer"
            options={ChatTextSize.literals}
            getLabel={(size) => chatTextSizeLabels[size]}
          />
        </Item.Group>
        <AssistantPreview />
      </Item.Section>
    </Item.Sections>
  );
}
