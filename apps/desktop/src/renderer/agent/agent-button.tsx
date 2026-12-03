import Navigation03Icon from "@hugeicons-pro/core-stroke-rounded/Navigation03Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { commandShortcut, isCommandKey } from "@jaquelene/ui/keyboard";
import { Tooltip } from "@jaquelene/ui/tooltip";
import { agentPanel, changeAgentPanel } from "#renderer/agent/agent-panel-state.ts";
import { useStore } from "#renderer/store.ts";
import { useWindowKeyDown } from "#renderer/use-window-key-down.ts";

const shortcutKey = "j";
const shortcut = commandShortcut(shortcutKey.toUpperCase());

function toggleAgentPanel() {
  changeAgentPanel({ isOpen: !agentPanel.get().isOpen });
}

export function AgentButton() {
  const { isOpen } = useStore(agentPanel);

  useWindowKeyDown((event) => {
    const { key, altKey, shiftKey, repeat } = event;
    if (!isCommandKey(event) || key !== shortcutKey || altKey || shiftKey || repeat) return;
    event.preventDefault();
    toggleAgentPanel();
  });

  return (
    <Tooltip.Root>
      <Tooltip.Trigger
        render={
          <button
            type="button"
            aria-expanded={isOpen}
            aria-keyshortcuts={shortcut.aria}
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
        <Tooltip.Shortcut>{shortcut.label}</Tooltip.Shortcut>
      </Tooltip.Content>
    </Tooltip.Root>
  );
}
