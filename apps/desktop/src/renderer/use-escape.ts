import { useRef } from "react";
import { useWindowKeyDown } from "#renderer/use-window-key-down.ts";

function findDialog(node: EventTarget | null) {
  return node instanceof Element ? node.closest("[role=dialog]") : null;
}

export function useEscape<T extends HTMLElement>(onEscape: () => void) {
  const anchor = useRef<T>(null);

  useWindowKeyDown((event) => {
    if (event.key !== "Escape" || event.isComposing || event.repeat) return;
    if (findDialog(event.target) === findDialog(anchor.current)) onEscape();
  });

  return anchor;
}
