interface Modifiers {
  metaKey: boolean;
  ctrlKey: boolean;
}

function isMac() {
  return document.documentElement.dataset.platform === "mac";
}

export function isCommandKey({ metaKey, ctrlKey }: Modifiers) {
  return isMac() ? metaKey && !ctrlKey : ctrlKey && !metaKey;
}

export function labelCommandShortcut(key: string) {
  return isMac() ? `⌘${key}` : `Ctrl+${key}`;
}

export function describeCommandShortcut(key: string) {
  return isMac() ? `Meta+${key}` : `Control+${key}`;
}
