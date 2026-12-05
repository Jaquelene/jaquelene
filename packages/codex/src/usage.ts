import type { HarnessUsage, TokenUsage } from "@jaquelene/harness";
import type { Notification } from "./protocol.ts";

type ThreadTokenUsage = Extract<Notification, { _tag: "thread/tokenUsage/updated" }>["tokenUsage"];

function toTokenUsage(usage: ThreadTokenUsage["total"]): TokenUsage {
  return {
    inputTokens: usage.inputTokens,
    cachedInputTokens: usage.cachedInputTokens,
    cacheWriteTokens: usage.cacheWriteInputTokens,
    outputTokens: usage.outputTokens,
    reasoningTokens: usage.reasoningOutputTokens,
  };
}

function subtract(totals: TokenUsage, before: TokenUsage): TokenUsage {
  return {
    inputTokens: totals.inputTokens - before.inputTokens,
    cachedInputTokens: totals.cachedInputTokens - before.cachedInputTokens,
    cacheWriteTokens: totals.cacheWriteTokens - before.cacheWriteTokens,
    outputTokens: totals.outputTokens - before.outputTokens,
    reasoningTokens: totals.reasoningTokens - before.reasoningTokens,
  };
}

export function makeTurnUsage() {
  let before: TokenUsage | undefined;
  return ({ total, last }: ThreadTokenUsage): HarnessUsage => {
    const totals = toTokenUsage(total);
    before ??= subtract(totals, toTokenUsage(last));
    return { ...subtract(totals, before), cost: null };
  };
}
