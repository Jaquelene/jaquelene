import type { TokenUsage } from "@jaquelene/harness";

export const noUsage: TokenUsage = {
  inputTokens: 0,
  cachedInputTokens: 0,
  cacheWriteTokens: 0,
  outputTokens: 0,
  reasoningTokens: 0,
};

export function subtract(totals: TokenUsage, before: TokenUsage): TokenUsage {
  return {
    inputTokens: totals.inputTokens - before.inputTokens,
    cachedInputTokens: totals.cachedInputTokens - before.cachedInputTokens,
    cacheWriteTokens: totals.cacheWriteTokens - before.cacheWriteTokens,
    outputTokens: totals.outputTokens - before.outputTokens,
    reasoningTokens: totals.reasoningTokens - before.reasoningTokens,
  };
}
