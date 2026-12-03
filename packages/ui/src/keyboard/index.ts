import { platform } from "#ui/platform/index.ts";

const isMac = platform === "mac";
const command = isMac ? { label: "⌘", aria: "Meta+" } : { label: "Ctrl+", aria: "Control+" };

export function isCommandKey({ metaKey, ctrlKey }: Pick<KeyboardEvent, "metaKey" | "ctrlKey">) {
  return isMac ? metaKey && !ctrlKey : ctrlKey && !metaKey;
}

export interface Shortcut {
  label: string;
  aria: string;
}

export const escapeShortcut: Shortcut = { label: "Esc", aria: "Escape" };
export const enterShortcut: Shortcut = { label: "↵", aria: "Enter" };

export function commandShortcut(key: string): Shortcut {
  return { label: command.label + key, aria: command.aria + key };
}
