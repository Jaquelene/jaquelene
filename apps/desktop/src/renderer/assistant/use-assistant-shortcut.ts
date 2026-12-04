import type { Shortcut } from "@jaquelene/ui/keyboard";
import { useNavigate } from "@tanstack/react-router";
import { toggleFrontmostAssistant } from "#renderer/assistant/assistant-host.ts";
import { useShortcut } from "#renderer/use-shortcut.ts";

export const assistantShortcut: Shortcut = { key: "j", command: true };

export function useAssistantShortcut() {
  const navigate = useNavigate();

  useShortcut(assistantShortcut, () => {
    if (!toggleFrontmostAssistant()) void navigate({ to: "/assistant" });
  });
}
