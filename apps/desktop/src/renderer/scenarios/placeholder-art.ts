function hash(text: string) {
  let value = 2166136261;
  for (const char of text) {
    value ^= char.codePointAt(0)!;
    value = Math.imul(value, 16777619);
  }
  return value >>> 0;
}

export function placeholderArt(seed: string) {
  const value = hash(seed);
  const hue = value % 360;
  const fraction = (shift: number) => ((value >>> shift) & 255) / 255;
  const color = (lightness: number, chroma: number, turn: number) =>
    `oklch(${lightness} ${chroma} ${(hue + turn + 360) % 360})`;
  const spot = (shift: number) =>
    `${Math.round(15 + fraction(shift) * 70)}% ${Math.round(10 + fraction(shift + 4) * 80)}%`;

  return [
    `radial-gradient(55% 75% at ${spot(0)}, ${color(0.74, 0.11, 0)}, transparent 70%)`,
    `radial-gradient(60% 80% at ${spot(8)}, ${color(0.6, 0.13, 48)}, transparent 72%)`,
    `radial-gradient(70% 90% at ${spot(16)}, ${color(0.42, 0.1, -52)}, transparent 75%)`,
    `linear-gradient(${Math.round(fraction(24) * 360)}deg, ${color(0.3, 0.06, 20)}, ${color(0.22, 0.05, -30)})`,
  ].join(", ");
}
