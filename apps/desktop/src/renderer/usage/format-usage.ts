const smallestCoin = 0.01;

const currency = { style: "currency", currency: "USD" } as const;
const standardFormat = new Intl.NumberFormat("en", currency);
const smallFormat = new Intl.NumberFormat("en", { ...currency, maximumSignificantDigits: 2 });
const countFormat = new Intl.NumberFormat("en");

export function formatCost(cost: number | null) {
  if (cost === null) return "Unknown";
  const format = cost > 0 && cost < smallestCoin ? smallFormat : standardFormat;
  return format.format(cost);
}

export function formatReplies(count: number) {
  return `${countFormat.format(count)} ${count === 1 ? "reply" : "replies"}`;
}
