interface Modifiers {
  metaKey: boolean;
  ctrlKey: boolean;
}

const isMac = document.documentElement.dataset.platform === "mac";
const command = isMac ? { label: "⌘", aria: "Meta+" } : { label: "Ctrl+", aria: "Control+" };

export function isCommandKey({ metaKey, ctrlKey }: Modifiers) {
  return isMac ? metaKey && !ctrlKey : ctrlKey && !metaKey;
}

export function commandShortcut(key: string) {
  return { label: command.label + key, aria: command.aria + key };
}
