const arrowSteps: Partial<Record<string, 1 | -1>> = { ArrowDown: 1, ArrowUp: -1 };

export function arrowStep(key: string) {
  return arrowSteps[key];
}

export function wrapIndex(index: number, length: number) {
  return ((index % length) + length) % length;
}
