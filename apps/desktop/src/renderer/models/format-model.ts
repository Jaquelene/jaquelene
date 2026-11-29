import type { Effort, Model } from "#bridge/providers.ts";

export const effortLabels: Record<Effort, string> = {
  none: "Off",
  minimal: "Minimal",
  low: "Low",
  medium: "Medium",
  high: "High",
  xhigh: "Extra high",
  max: "Max",
};

const promptTokensPerCompletionToken = 3;
const lowPrice = 0.5;
const highPrice = 3;

const contextFormat = new Intl.NumberFormat("en", { notation: "compact" });
const priceFormat = new Intl.NumberFormat("en", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 4,
});

function isFree({ promptPrice, completionPrice }: Model) {
  return promptPrice === 0 && completionPrice === 0;
}

export function formatPriceLevel(model: Model) {
  if (isFree(model)) return "Free";
  const price =
    (model.promptPrice * promptTokensPerCompletionToken + model.completionPrice) /
    (promptTokensPerCompletionToken + 1);
  if (price < lowPrice) return "$";
  return price < highPrice ? "$$" : "$$$";
}

export function formatModelDetails(model: Model) {
  const context = `${contextFormat.format(model.contextLength)} context`;
  if (isFree(model)) return `${context} · Free`;

  const promptPrice = priceFormat.format(model.promptPrice);
  const completionPrice = priceFormat.format(model.completionPrice);
  return `${context} · ${promptPrice} in · ${completionPrice} out per 1M tokens`;
}
