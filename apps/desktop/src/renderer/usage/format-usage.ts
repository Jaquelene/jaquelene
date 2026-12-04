import type { ModelUsage } from "#bridge/usage.ts";
import { formatTokens } from "#renderer/format-tokens.ts";
import { sum } from "#renderer/usage/sum.ts";
import { groupByKind, usageKinds } from "#renderer/usage/usage-kinds.ts";

const oneCent = 0.01;

const currency = { style: "currency", currency: "USD" } as const;
const standardFormat = new Intl.NumberFormat("en", currency);
const smallFormat = new Intl.NumberFormat("en", { ...currency, maximumSignificantDigits: 2 });
const countFormat = new Intl.NumberFormat("en");

export function formatCost(cost: number | null) {
  if (cost === null) return "Unknown";
  const format = cost > 0 && cost < oneCent ? smallFormat : standardFormat;
  return format.format(cost);
}

export function formatTokenCount(tokens: number | null) {
  return tokens === null ? "Unknown" : formatTokens(tokens);
}

export function formatCount(count: number) {
  return countFormat.format(count);
}

export function formatRequests(
  models: readonly ModelUsage[],
  select: (model: ModelUsage) => number,
) {
  return groupByKind(models)
    .flatMap(({ kind, records }) => {
      const count = sum(records.map(select));
      const [one, many] = usageKinds[kind].units;
      return count === 0 ? [] : [`${formatCount(count)} ${count === 1 ? one : many}`];
    })
    .join(" · ");
}
