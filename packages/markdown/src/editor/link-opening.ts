import { EditorView, keymap, ViewPlugin } from "@codemirror/view";
import { linkStyles } from "#markdown/editor/link-styles.ts";

function open(href: string) {
  window.open(href, "_blank", "noreferrer");
}

function findClickedHref({ button, metaKey, target }: MouseEvent) {
  if (button !== 0 || !metaKey || !(target instanceof Element)) return undefined;
  return target.closest<HTMLElement>("[data-href]")?.dataset.href;
}

function findHrefAtCursor(view: EditorView): string | undefined {
  const { head } = view.state.selection.main;
  let href: string | undefined;
  view.plugin(linkStyles)?.decorations.between(head, head, (_from, _to, { spec }) => {
    href ??= spec.attributes?.["data-href"];
  });
  return href;
}

function openAtCursor(view: EditorView, event: KeyboardEvent) {
  if (event.key !== "Enter" || !event.metaKey || event.isComposing) return false;
  const href = findHrefAtCursor(view);
  if (!href) return false;
  if (!event.repeat) open(href);
  return true;
}

const commandKeyState = ViewPlugin.define(({ dom }) => {
  const listeners = new AbortController();
  const { signal } = listeners;

  function update({ metaKey }: KeyboardEvent) {
    dom.toggleAttribute("data-opening-links", metaKey);
  }

  window.addEventListener("keydown", update, { signal });
  window.addEventListener("keyup", update, { signal });
  window.addEventListener("blur", () => dom.removeAttribute("data-opening-links"), { signal });
  return { destroy: () => listeners.abort() };
});

export const linkOpening = [
  commandKeyState,
  keymap.of([{ any: openAtCursor }]),
  EditorView.domEventHandlers({
    mousedown: (event) => findClickedHref(event) !== undefined,
    click(event) {
      const href = findClickedHref(event);
      if (!href) return false;
      open(href);
      return true;
    },
  }),
];
