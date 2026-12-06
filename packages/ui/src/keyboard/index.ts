import { platform } from "#ui/platform/index.ts";

export interface Shortcut {
  key: string;
  command?: boolean;
}

const isMac = platform === "mac";
const command = isMac ? { label: "⌘", aria: "Meta+" } : { label: "Ctrl+", aria: "Control+" };
const keyLabels: Partial<Record<string, string>> = {
  Escape: "Esc",
  Enter: "↵",
  Backspace: "⌫",
  ArrowLeft: "←",
  ArrowRight: "→",
};

export const escapeShortcut: Shortcut = { key: "Escape" };
export const enterShortcut: Shortcut = { key: "Enter" };

export function isCommandKey({ metaKey, ctrlKey }: Pick<KeyboardEvent, "metaKey" | "ctrlKey">) {
  return isMac ? metaKey && !ctrlKey : ctrlKey && !metaKey;
}

export function shortcutLabel(shortcut: Shortcut) {
  const key = keyLabels[shortcut.key] ?? shortcut.key.toUpperCase();
  return shortcut.command ? command.label + key : key;
}

export function shortcutAria(shortcut: Shortcut) {
  const key = shortcut.key.length === 1 ? shortcut.key.toUpperCase() : shortcut.key;
  return shortcut.command ? command.aria + key : key;
}

export function matchesShortcut(event: KeyboardEvent, shortcut: Shortcut) {
  if (event.key.toLowerCase() !== shortcut.key.toLowerCase()) return false;
  return shortcut.command ? isCommandKey(event) && !event.altKey : !event.metaKey && !event.ctrlKey;
}
