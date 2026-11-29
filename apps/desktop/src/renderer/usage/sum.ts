export function sum(values: readonly number[]) {
  return values.reduce((total, value) => total + value, 0);
}

export function sumKnown(values: readonly (number | null)[]) {
  const known = values.filter((value) => value !== null);
  return known.length > 0 ? sum(known) : null;
}
