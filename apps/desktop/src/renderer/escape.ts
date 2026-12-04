import { escapeShortcut } from "@jaquelene/ui/keyboard";
import { useEffect, useEffectEvent } from "react";
import { isPressed } from "#renderer/use-shortcut.ts";

const layers: (() => void)[] = [];

function escapeTopLayer(event: KeyboardEvent) {
  const top = layers.at(-1);
  if (!top || !isPressed(event, escapeShortcut)) return;
  event.preventDefault();
  top();
}

function addLayer(layer: () => void) {
  if (layers.length === 0) window.addEventListener("keydown", escapeTopLayer);
  layers.push(layer);
}

function removeLayer(layer: () => void) {
  layers.splice(layers.indexOf(layer), 1);
  if (layers.length === 0) window.removeEventListener("keydown", escapeTopLayer);
}

export function useEscape(isActive: boolean, onEscape: () => void) {
  const dismiss = useEffectEvent(onEscape);

  useEffect(() => {
    if (!isActive) return;
    const layer = () => dismiss();
    addLayer(layer);
    return () => removeLayer(layer);
  }, [isActive]);
}
