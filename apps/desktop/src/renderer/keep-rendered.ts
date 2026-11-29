import { defaultRangeExtractor, type Range } from "@tanstack/react-virtual";

export function keepRendered(index: number) {
  return (range: Range) =>
    [...new Set([...defaultRangeExtractor(range), index])].sort((a, b) => a - b);
}
