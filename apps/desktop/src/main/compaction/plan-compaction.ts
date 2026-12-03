import type { ChatMessage } from "#bridge/chats.ts";
import type { CompactionThreshold, RecentLength } from "#bridge/compaction.ts";

const charsPerToken = 3.5;
const fallbackContextLength = 128_000;
const minFoldShare = 0.1;
const maxRecentShare = 0.35;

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

export function estimateTokens(text: string) {
  return Math.ceil(text.length / charsPerToken);
}

export interface Budget {
  readonly window: number;
  readonly limit: number;
  readonly recent: number;
  readonly summary: number;
}

export function makeBudget(
  contextLength: number | null,
  threshold: CompactionThreshold,
  recent: RecentLength,
): Budget {
  const window = contextLength ?? fallbackContextLength;
  const limit = Math.floor(window * thresholdShares[threshold]);
  return {
    window,
    limit,
    recent: Math.min(recentTokens[recent], Math.floor(limit * maxRecentShare)),
    summary: Math.min(6_000, Math.max(1_000, Math.floor(limit * 0.08))),
  };
}

export interface Plan {
  readonly fold: ReadonlyArray<ChatMessage>;
  readonly keep: ReadonlyArray<ChatMessage>;
  readonly before: number;
}

function sum(messages: ReadonlyArray<ChatMessage>) {
  return messages.reduce((total, { text }) => total + estimateTokens(text), 0);
}

function findCut(messages: ReadonlyArray<ChatMessage>, recent: number) {
  let start = messages.length;
  let kept = 0;
  while (start > 1 && kept < recent) kept += estimateTokens(messages[--start]?.text ?? "");
  const isPrompt = (index: number) => messages[index]?.role === "user";
  for (let index = start; index > 0; index--) if (isPrompt(index)) return index;
  for (let index = start + 1; index < messages.length; index++) if (isPrompt(index)) return index;
  return 0;
}

export function splitForSummary(messages: ReadonlyArray<ChatMessage>, maxTokens: number) {
  const chunks: ChatMessage[][] = [];
  let size = Infinity;
  for (const message of messages) {
    const tokens = estimateTokens(message.text);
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

export function planCompaction(
  budget: Budget,
  fixedTokens: number,
  messages: ReadonlyArray<ChatMessage>,
): Plan | null {
  const before = fixedTokens + sum(messages);
  if (before <= budget.limit) return null;
  const cut = findCut(messages, budget.recent);
  const fold = messages.slice(0, cut);
  if (fold.length === 0 || sum(fold) < budget.limit * minFoldShare) return null;
  return { fold, keep: messages.slice(cut), before };
}
