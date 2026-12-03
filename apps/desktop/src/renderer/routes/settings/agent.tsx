import { Item } from "@jaquelene/ui/item";
import { createFileRoute } from "@tanstack/react-router";
import { agentFont, agentShowsThinking, agentTextSize } from "#renderer/agent/agent-display.ts";
import { AgentPreview } from "#renderer/agent/agent-preview.tsx";
import {
  ChatFont,
  chatFontLabels,
  ChatTextSize,
  chatTextSizeLabels,
} from "#renderer/chats/chat-display.tsx";
import { PreferenceSelectItem } from "#renderer/preferences/preference-select-item.tsx";
import { PreferenceSwitchItem } from "#renderer/preferences/preference-switch-item.tsx";
import { providers } from "#renderer/providers/providers.ts";

export const Route = createFileRoute("/settings/agent")({
  staticData: { title: "Agent" },
  preload: false,
  loader: providers.load,
  component: Agent,
});

function Agent() {
  return (
    <Item.Sections>
      <Item.Group>
        <PreferenceSwitchItem
          preference={agentShowsThinking}
          label="Show thinking"
          description="See how the model worked out its reply"
        />
      </Item.Group>
      <Item.Section>
        <Item.SectionTitle>Text</Item.SectionTitle>
        <Item.Group>
          <PreferenceSelectItem
            preference={agentFont}
            label="Font"
            description="Choose the typeface for messages and the composer"
            options={ChatFont.literals}
            getLabel={(font) => chatFontLabels[font]}
          />
          <PreferenceSelectItem
            preference={agentTextSize}
            label="Text size"
            description="Adjust the size of messages and the composer"
            options={ChatTextSize.literals}
            getLabel={(size) => chatTextSizeLabels[size]}
          />
        </Item.Group>
        <AgentPreview />
      </Item.Section>
    </Item.Sections>
  );
}
