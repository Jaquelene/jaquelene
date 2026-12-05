export const emphasizedEasing = "cubic-bezier(0.2, 0, 0, 1)";

const minMs = 150;
const maxMs = 350;
const baseMs = 100;
const msPerRootPixel = 10;
const outShare = 0.8;

export function durationFor(distance: number, direction: "in" | "out" = "in") {
  const ms = Math.min(maxMs, Math.max(minMs, baseMs + msPerRootPixel * Math.sqrt(distance)));
  return direction === "out" ? ms * outShare : ms;
}
