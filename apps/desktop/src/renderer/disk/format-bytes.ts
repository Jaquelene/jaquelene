const formats = ["kilobyte", "megabyte", "gigabyte"].map(
  (unit) => new Intl.NumberFormat("en", { style: "unit", unit, maximumFractionDigits: 1 }),
);

export function formatBytes(bytes: number) {
  const power = Math.floor(Math.log10(Math.max(bytes, 1)) / 3);
  const index = Math.min(Math.max(power - 1, 0), formats.length - 1);
  return formats[index]?.format(bytes / 1000 ** (index + 1));
}
