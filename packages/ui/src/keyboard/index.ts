import { platform } from "#ui/platform/index.ts";

const isMac = platform === "mac";
const command = isMac ? { label: "⌘", aria: "Meta+" } : { label: "Ctrl+", aria: "Control+" };

export function isCommandKey({ metaKey, ctrlKey }: Pick<KeyboardEvent, "metaKey" | "ctrlKey">) {
  return isMac ? metaKey && !ctrlKey : ctrlKey && !metaKey;
}

export const escapeShortcut = { label: "Esc", aria: "Escape" };
export const enterShortcut = { label: "↵", aria: "Enter" };

export function commandShortcut(key: string) {
  return { label: command.label + key, aria: command.aria + key };
}
