import { EditorView, keymap, ViewPlugin } from "@codemirror/view";
import { isCommandKey } from "@jaquelene/ui/keyboard";
import { findHrefAtCursor, findHrefAtElement } from "#markdown/editor/link-decorations.ts";

function openLink(href: string) {
  window.open(href, "_blank", "noreferrer");
}

function findClickedHref(event: MouseEvent) {
  const { button, target } = event;
  if (button !== 0 || !isCommandKey(event) || !(target instanceof Element)) return undefined;
  return findHrefAtElement(target);
}

function openAtCursor(view: EditorView, event: KeyboardEvent) {
  if (event.key !== "Enter" || !isCommandKey(event) || event.isComposing) return false;
  const href = findHrefAtCursor(view);
  if (!href) return false;
  if (!event.repeat) openLink(href);
  return true;
}

const commandKeyState = ViewPlugin.define(({ dom }) => {
  const listeners = new AbortController();
  const { signal } = listeners;
  const setHeld = (isHeld: boolean) => dom.toggleAttribute("data-command-held", isHeld);

  window.addEventListener("keydown", (event) => setHeld(isCommandKey(event)), { signal });
  window.addEventListener("keyup", (event) => setHeld(isCommandKey(event)), { signal });
  window.addEventListener("blur", () => setHeld(false), { signal });
  return { destroy: () => listeners.abort() };
});

export const linkOpening = [
  commandKeyState,
  keymap.of([{ any: openAtCursor }]),
  EditorView.domEventHandlers({
    mousedown: (event) => Boolean(findClickedHref(event)),
    click(event) {
      const href = findClickedHref(event);
      if (href) openLink(href);
      return Boolean(href);
    },
  }),
];
