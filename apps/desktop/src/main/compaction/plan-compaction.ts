import type { ChatMessage } from "#bridge/chats.ts";
import type { CompactionThreshold, RecentLength } from "#bridge/compaction.ts";

const charsPerToken = 3.5;
const fallbackContextLength = 128_000;
const minFoldShare = 0.1;
const maxKeepShare = 0.35;
const summaryShare = 0.08;
const summaryTokenRange = { min: 1_000, max: 6_000 };
const offerShare = 0.5;
const maxOfferTokens = 100_000;

const thresholdShares: Record<CompactionThreshold, number> = {
  early: 0.5,
  balanced: 0.7,
  late: 0.85,
};

const recentTokens: Record<RecentLength, number> = {
  short: 4_000,
  medium: 12_000,
  long: 24_000,
};

export function countTokens(...texts: ReadonlyArray<string>) {
  return texts.reduce((total, text) => total + Math.ceil(text.length / charsPerToken), 0);
}

function countMessageTokens(messages: ReadonlyArray<ChatMessage>) {
  return countTokens(...messages.map(({ text }) => text));
}

export interface Budget {
  readonly window: number;
  readonly limit: number;
  readonly keepTokens: number;
  readonly summaryTokens: number;
}

export function makeBudget(
  contextLength: number | null,
  threshold: CompactionThreshold,
  recent: RecentLength,
): Budget {
  const window = contextLength ?? fallbackContextLength;
  const limit = Math.floor(window * thresholdShares[threshold]);
  const summaryTokens = Math.floor(limit * summaryShare);
  return {
    window,
    limit,
    keepTokens: Math.min(recentTokens[recent], Math.floor(limit * maxKeepShare)),
    summaryTokens: Math.min(summaryTokenRange.max, Math.max(summaryTokenRange.min, summaryTokens)),
  };
}

export interface Plan {
  readonly fold: ReadonlyArray<ChatMessage>;
  readonly keep: ReadonlyArray<ChatMessage>;
  readonly before: number;
}

function findCut(messages: ReadonlyArray<ChatMessage>, keepTokens: number) {
  let start = messages.length;
  let kept = 0;
  while (start > 1 && kept < keepTokens) kept += countTokens(messages[--start]?.text ?? "");
  const isPrompt = (index: number) => messages[index]?.role === "user";
  for (let index = start; index > 0; index--) if (isPrompt(index)) return index;
  for (let index = start + 1; index < messages.length; index++) if (isPrompt(index)) return index;
  return 0;
}

export function isWorthOffering(budget: Budget, tokens: number) {
  return tokens >= Math.min(maxOfferTokens, budget.limit * offerShare);
}

export function planCompaction(
  budget: Budget,
  fixedTokens: number,
  messages: ReadonlyArray<ChatMessage>,
  force = false,
): Plan | null {
  const before = fixedTokens + countMessageTokens(messages);
  if (!force && before <= budget.limit) return null;
  const cut = findCut(messages, budget.keepTokens);
  const fold = messages.slice(0, cut);
  if (fold.length === 0 || countMessageTokens(fold) < budget.limit * minFoldShare) return null;
  return { fold, keep: messages.slice(cut), before };
}

export function splitForSummary(messages: ReadonlyArray<ChatMessage>, maxTokens: number) {
  const chunks: ChatMessage[][] = [];
  let size = Infinity;
  for (const message of messages) {
    const tokens = countTokens(message.text);
    const last = chunks.at(-1);
    if (last && size + tokens <= maxTokens) {
      last.push(message);
      size += tokens;
    } else {
      chunks.push([message]);
      size = tokens;
    }
  }
  return chunks;
}
