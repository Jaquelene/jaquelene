const format = new Intl.NumberFormat("en", { notation: "compact" });

export function formatTokens(tokens: number) {
  return format.format(tokens);
}
