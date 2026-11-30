import { EditorView, keymap, ViewPlugin } from "@codemirror/view";
import { linkStyles } from "#markdown/editor/link-styles.ts";

function openLink(href: string) {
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
  if (!event.repeat) openLink(href);
  return true;
}

const commandKeyState = ViewPlugin.define(({ dom }) => {
  const listeners = new AbortController();
  const { signal } = listeners;
  const setHeld = (isHeld: boolean) => dom.toggleAttribute("data-command-held", isHeld);

  window.addEventListener("keydown", ({ metaKey }) => setHeld(metaKey), { signal });
  window.addEventListener("keyup", ({ metaKey }) => setHeld(metaKey), { signal });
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
