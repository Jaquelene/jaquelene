export interface ChatUsage {
  readonly inputTokens: number;
  readonly cachedInputTokens: number;
  readonly cacheWriteTokens: number;
  readonly outputTokens: number;
  readonly reasoningTokens: number;
}

export const noUsage: ChatUsage = {
  inputTokens: 0,
  cachedInputTokens: 0,
  cacheWriteTokens: 0,
  outputTokens: 0,
  reasoningTokens: 0,
};

export function subtract(totals: ChatUsage, before: ChatUsage): ChatUsage {
  return {
    inputTokens: totals.inputTokens - before.inputTokens,
    cachedInputTokens: totals.cachedInputTokens - before.cachedInputTokens,
    cacheWriteTokens: totals.cacheWriteTokens - before.cacheWriteTokens,
    outputTokens: totals.outputTokens - before.outputTokens,
    reasoningTokens: totals.reasoningTokens - before.reasoningTokens,
  };
}
