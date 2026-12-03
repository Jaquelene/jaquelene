import type { Shortcut } from "@jaquelene/ui/keyboard";
import { useNavigate } from "@tanstack/react-router";
import { toggleFrontmostAgent } from "#renderer/agent/agent-panel-state.ts";
import { useShortcut } from "#renderer/use-shortcut.ts";

export const agentShortcut: Shortcut = { key: "j", command: true };

export function useAgentShortcut() {
  const navigate = useNavigate();

  useShortcut(agentShortcut, () => {
    if (!toggleFrontmostAgent()) void navigate({ to: "/agent" });
  });
}
