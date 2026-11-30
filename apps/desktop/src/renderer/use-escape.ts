import { useWindowKeyDown } from "#renderer/use-window-key-down.ts";

export function useEscape(onEscape: () => void) {
  useWindowKeyDown((event) => {
    if (event.key === "Escape" && !event.isComposing && !event.repeat) onEscape();
  });
}
