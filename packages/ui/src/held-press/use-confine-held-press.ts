import { useEffect } from "react";
import { isPressKey } from "#ui/press-key.ts";

export function useConfineHeldPress() {
  useEffect(() => {
    let pressed: EventTarget | null = null;

    function handleKeyDown(event: KeyboardEvent) {
      if (!isPressKey(event.key)) return;
      if (!event.repeat) {
        pressed = event.target;
      } else if (event.target !== pressed) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    }

    window.addEventListener("keydown", handleKeyDown, true);
    return () => window.removeEventListener("keydown", handleKeyDown, true);
  }, []);
}
