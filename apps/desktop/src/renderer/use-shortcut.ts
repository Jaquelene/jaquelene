import { matchesShortcut, type Shortcut } from "@jaquelene/ui/keyboard";
import type { RefObject } from "react";
import { useWindowKeyDown } from "#renderer/use-window-key-down.ts";

const shortcutExclusions =
  "input, textarea, select, [contenteditable], [role=dialog], [role=alertdialog], [role=menu], [role=listbox]";

interface Options {
  scope?: RefObject<Element | null>;
}

function findDialog(node: EventTarget | null) {
  return node instanceof Element ? node.closest("[role=dialog]") : null;
}

function isAllowed(event: KeyboardEvent, shortcut: Shortcut, scope: Options["scope"]) {
  if (scope) return findDialog(event.target) === findDialog(scope.current);
  if (shortcut.command) return true;
  if (event.defaultPrevented) return false;
  return !(event.target instanceof Element && event.target.closest(shortcutExclusions));
}

export function useShortcuts(
  shortcuts: readonly Shortcut[],
  onPress: (index: number, event: KeyboardEvent) => void,
  { scope }: Options = {},
) {
  useWindowKeyDown((event) => {
    if (event.repeat || event.isComposing) return;
    const index = shortcuts.findIndex((shortcut) => matchesShortcut(event, shortcut));
    const shortcut = shortcuts[index];
    if (!shortcut) return;
    if (!isAllowed(event, shortcut, scope)) return;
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
