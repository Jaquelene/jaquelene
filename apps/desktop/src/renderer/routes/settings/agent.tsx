import { Item } from "@jaquelene/ui/item";
import { createFileRoute } from "@tanstack/react-router";
import { AccessLevel } from "#bridge/approvals.ts";
import {
  accessLevel,
  accessLevelDescriptions,
  accessLevelLabels,
  loadAccessLevel,
} from "#renderer/agent/access-level.ts";
import { agentFont, agentShowThinking, agentTextSize } from "#renderer/agent/agent-display.ts";
import { AgentPreview } from "#renderer/agent/agent-preview.tsx";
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

export const Route = createFileRoute("/settings/agent")({
  staticData: { title: "Agent" },
  preload: false,
  loader: () => Promise.all([providers.load(), loadAccessLevel()]),
  component: Agent,
});

function Agent() {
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
        <ShowThinkingItem preference={agentShowThinking} />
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
