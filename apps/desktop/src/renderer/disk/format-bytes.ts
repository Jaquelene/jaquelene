function createFormat(unit: string) {
  return new Intl.NumberFormat("en", { style: "unit", unit, maximumFractionDigits: 1 });
}

const kilobytes = createFormat("kilobyte");
const megabytes = createFormat("megabyte");
const gigabytes = createFormat("gigabyte");

export function formatBytes(bytes: number) {
  if (bytes >= 1e9) return gigabytes.format(bytes / 1e9);
  if (bytes >= 1e6) return megabytes.format(bytes / 1e6);
  return kilobytes.format(bytes / 1e3);
}
