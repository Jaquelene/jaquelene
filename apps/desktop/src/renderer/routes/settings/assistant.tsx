import { Item } from "@jaquelene/ui/item";
import { createFileRoute } from "@tanstack/react-router";
import { AccessLevel } from "#bridge/approvals.ts";
import {
  accessLevel,
  accessLevelDescriptions,
  accessLevelLabels,
  loadAccessLevel,
} from "#renderer/assistant/access-level.ts";
import {
  assistantFont,
  assistantShowThinking,
  assistantTextSize,
} from "#renderer/assistant/assistant-display.ts";
import { AssistantPreview } from "#renderer/assistant/assistant-preview.tsx";
import {
  ChatFont,
  chatFontLabels,
  ChatTextSize,
  chatTextSizeLabels,
} from "#renderer/chats/chat-display.tsx";
import { ShowThinkingItem } from "#renderer/chats/show-thinking-item.tsx";
import { PreferenceSelectItem } from "#renderer/preferences/preference-select-item.tsx";
import { providers } from "#renderer/providers/providers.ts";
import { useStore } from "#renderer/store.ts";

export const Route = createFileRoute("/settings/assistant")({
  staticData: { title: "Assistant" },
  preload: false,
  loader: () => Promise.all([providers.load(), loadAccessLevel()]),
  component: Assistant,
});

function Assistant() {
  return (
    <Item.Sections>
      <Item.Group>
        <PreferenceSelectItem
          preference={accessLevel}
          label="Access"
          description={accessLevelDescriptions[useStore(accessLevel)]}
          options={AccessLevel.literals}
          getLabel={(level) => accessLevelLabels[level]}
        />
        <ShowThinkingItem preference={assistantShowThinking} />
      </Item.Group>
      <Item.Section>
        <Item.SectionTitle>Text</Item.SectionTitle>
        <Item.Group>
          <PreferenceSelectItem
            preference={assistantFont}
            label="Font"
            description="Choose the typeface for messages and the composer"
            options={ChatFont.literals}
            getLabel={(font) => chatFontLabels[font]}
          />
          <PreferenceSelectItem
            preference={assistantTextSize}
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
