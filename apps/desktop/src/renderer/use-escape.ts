import { useRef } from "react";
import { useWindowKeyDown } from "#renderer/use-window-key-down.ts";

const scopeAttribute = "data-escape-scope";

export const escapeScope = { [scopeAttribute]: "" };

function findScope(node: EventTarget | null) {
  return node instanceof Element ? node.closest(`[${scopeAttribute}]`) : null;
}

export function useEscape<T extends HTMLElement>(onEscape: () => void) {
  const anchor = useRef<T>(null);

  useWindowKeyDown((event) => {
    if (event.key !== "Escape" || event.isComposing || event.repeat) return;
    if (findScope(event.target) === findScope(anchor.current)) onEscape();
  });

  return anchor;
}
