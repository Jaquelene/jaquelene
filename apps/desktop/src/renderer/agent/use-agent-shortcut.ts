import type { Shortcut } from "@jaquelene/ui/keyboard";
import { useNavigate } from "@tanstack/react-router";
import { frontmostAgentHost } from "#renderer/agent/agent-panel-state.ts";
import { useShortcut } from "#renderer/use-shortcut.ts";

export const agentShortcut: Shortcut = { key: "j", command: true };

export function useAgentShortcut() {
  const navigate = useNavigate();

  useShortcut(agentShortcut, () => {
    const host = frontmostAgentHost();
    if (host) host.toggleAgent();
    else void navigate({ to: "/agent" });
  });
}
