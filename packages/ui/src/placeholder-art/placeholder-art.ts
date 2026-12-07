import { useEffect, useSyncExternalStore } from "react";

const palettes = [
  ["#2b1a5e", "#6b3a7d", "#c96f7c", "#efae8a", "#f9dcbf"],
  ["#0b2239", "#1f4e6b", "#3f8aa0", "#9fd3c7", "#eef6e6"],
  ["#1f0a12", "#6e1423", "#c44536", "#f19c65", "#fde8c8"],
  ["#140f3a", "#3a2f8f", "#7b6fd6", "#c3b5f2", "#f3eefc"],
  ["#0e2219", "#245c45", "#5ea67c", "#b8dfb0", "#f2f7e4"],
  ["#2a0f2e", "#6d2b5b", "#c0567f", "#f2a3b3", "#fde6ea"],
  ["#1c1408", "#5b3d12", "#b07a2a", "#e8c27a", "#fbf0d6"],
  ["#0f2a33", "#245b63", "#4f9d95", "#f0b48a", "#fde9d6"],
  ["#0a0f24", "#1d2b5a", "#4a5fa8", "#a7b6e6", "#eef1fb"],
  ["#1d0b2b", "#4b1d5e", "#a23b72", "#f18f5b", "#fbd9a0"],
  ["#0d1f2d", "#2b4c63", "#6f97ad", "#c4dce6", "#f5fafc"],
  ["#062a3a", "#0f6170", "#e0726b", "#f6b49a", "#fff0e5"],
];

const width = 320;
const height = 180;
const bleed = 120;
const urls = new Map<string, string>();

function randomFrom(seed: string) {
  let state = 2166136261;
  for (const char of seed) state = Math.imul(state ^ char.codePointAt(0)!, 16777619);
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function design(seed: string) {
  const random = randomFrom(seed);
  const palette = palettes[Math.floor(random() * palettes.length)]!;
  const degrees = (random() < 0.5 ? 35 : 145) + (random() - 0.5) * 60 + (random() < 0.5 ? 180 : 0);
  const stops = palette.map((color, index) => ({
    color,
    offset: (index / (palette.length - 1)) * 0.84 + 0.08 + (random() - 0.5) * 0.06,
  }));
  const frequency = (0.003 + random() * 0.006).toFixed(4);
  const warp = Math.round(70 + random() * 110);
  const noiseSeed = Math.floor(random() * 1000);
  return { degrees, stops, frequency, warp, noiseSeed };
}

function draw(seed: string) {
  const { degrees, stops, frequency, warp, noiseSeed } = design(seed);
  const dx = Math.cos((degrees * Math.PI) / 180) / 2;
  const dy = Math.sin((degrees * Math.PI) / 180) / 2;
  const svgStops = stops
    .map(({ color, offset }) => `<stop offset="${offset.toFixed(3)}" stop-color="${color}"/>`)
    .join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><defs><linearGradient id="g" x1="${0.5 - dx}" y1="${0.5 - dy}" x2="${0.5 + dx}" y2="${0.5 + dy}">${svgStops}</linearGradient><filter id="f" x="-40" y="-40" width="${width + 80}" height="${height + 80}" filterUnits="userSpaceOnUse"><feTurbulence type="fractalNoise" baseFrequency="${frequency}" numOctaves="2" seed="${noiseSeed}" result="noise"/><feDisplacementMap in="SourceGraphic" in2="noise" scale="${warp}" xChannelSelector="R" yChannelSelector="G"/><feGaussianBlur stdDeviation="3"/></filter></defs><rect x="${-bleed}" y="${-bleed}" width="${width + bleed * 2}" height="${height + bleed * 2}" fill="url(#g)" filter="url(#f)"/></svg>`;
}

function svgUrl(seed: string) {
  return `data:image/svg+xml,${encodeURIComponent(draw(seed))}`;
}

export function placeholderArt(seed: string) {
  let url = urls.get(seed);
  if (!url) {
    url = `url("${svgUrl(seed)}")`;
    urls.set(seed, url);
  }
  return url;
}

function placeholderGradient(seed: string) {
  const { degrees, stops } = design(seed);
  const colorStops = stops.map(({ color, offset }) => `${color} ${(offset * 100).toFixed(1)}%`);
  return `linear-gradient(${(degrees + 90).toFixed(1)}deg, ${colorStops.join(", ")})`;
}

const bitmaps = new Map<string, string>();
const rendering = new Set<string>();
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

async function rasterize(seed: string) {
  const image = new Image(width, height);
  image.src = svgUrl(seed);
  await image.decode();
  const canvas = new OffscreenCanvas(width, height);
  canvas.getContext("2d")!.drawImage(image, 0, 0, width, height);
  const blob = await canvas.convertToBlob();
  return `url("${URL.createObjectURL(blob)}")`;
}

function render(seed: string) {
  if (bitmaps.has(seed) || rendering.has(seed)) return;
  rendering.add(seed);
  void rasterize(seed)
    .catch(() => placeholderArt(seed))
    .then((url) => {
      rendering.delete(seed);
      bitmaps.set(seed, url);
      for (const listener of listeners) listener();
    });
}

export function usePlaceholderArt(seed: string) {
  const bitmap = useSyncExternalStore(subscribe, () => bitmaps.get(seed));
  useEffect(() => render(seed), [seed]);
  return bitmap ?? placeholderGradient(seed);
}
