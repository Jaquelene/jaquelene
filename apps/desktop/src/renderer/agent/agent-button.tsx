import Navigation03Icon from "@hugeicons-pro/core-stroke-rounded/Navigation03Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { type Shortcut, shortcutAria, shortcutLabel } from "@jaquelene/ui/keyboard";
import { Tooltip } from "@jaquelene/ui/tooltip";
import { agentPanel, changeAgentPanel } from "#renderer/agent/agent-panel-state.ts";
import { useStore } from "#renderer/store.ts";
import { useShortcut } from "#renderer/use-shortcut.ts";

const shortcut: Shortcut = { key: "j", command: true };

function toggleAgentPanel() {
  changeAgentPanel({ isOpen: !agentPanel.get().isOpen });
}

export function AgentButton() {
  const { isOpen } = useStore(agentPanel);

  useShortcut(shortcut, toggleAgentPanel);

  return (
    <Tooltip.Root>
      <Tooltip.Trigger
        render={
          <button
            type="button"
            aria-expanded={isOpen}
            aria-keyshortcuts={shortcutAria(shortcut)}
            className="interactive-quiet window-no-drag flex h-7 items-center gap-1.5 rounded-lg px-2.5 aria-expanded:bg-fill aria-expanded:text-foreground"
            onClick={toggleAgentPanel}
          />
        }
      >
        <HugeiconsIcon icon={Navigation03Icon} className="size-4" />
        Agent
      </Tooltip.Trigger>
      <Tooltip.Content side="top">
        {isOpen ? "Close the agent" : "Open the agent"}
        <Tooltip.Shortcut>{shortcutLabel(shortcut)}</Tooltip.Shortcut>
      </Tooltip.Content>
    </Tooltip.Root>
  );
}
