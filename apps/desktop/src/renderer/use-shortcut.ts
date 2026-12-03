import { matchesShortcut, type Shortcut } from "@jaquelene/ui/keyboard";
import { useWindowKeyDown } from "#renderer/use-window-key-down.ts";

const shortcutExclusions =
  "input, textarea, select, [contenteditable], [role=dialog], [role=alertdialog], [role=menu], [role=listbox]";

interface Options {
  anywhere?: boolean;
}

function isExcluded(event: KeyboardEvent) {
  if (event.defaultPrevented) return true;
  return event.target instanceof Element && event.target.closest(shortcutExclusions) !== null;
}

export function useShortcuts(
  shortcuts: readonly Shortcut[],
  onPress: (index: number, event: KeyboardEvent) => void,
  { anywhere }: Options = {},
) {
  useWindowKeyDown((event) => {
    if (event.repeat || event.isComposing) return;
    const index = shortcuts.findIndex((shortcut) => matchesShortcut(event, shortcut));
    const shortcut = shortcuts[index];
    if (!shortcut) return;
    if (!(anywhere ?? shortcut.command) && isExcluded(event)) return;
    event.preventDefault();
    onPress(index, event);
  });
}

export function useShortcut(
  shortcut: Shortcut,
  onPress: (event: KeyboardEvent) => void,
  options?: Options,
) {
  useShortcuts([shortcut], (_, event) => onPress(event), options);
}
