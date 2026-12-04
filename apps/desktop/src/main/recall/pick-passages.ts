import type { ChatMessage } from "#bridge/chats.ts";
import type { TokenCounter } from "#main/chats/count-tokens.ts";

const termPattern = /[\p{L}\p{N}]{3,}/gu;
const maxQueryTerms = 64;

export function toSearchQuery(texts: ReadonlyArray<string>) {
  const terms = new Set<string>();
  const words = texts.flatMap((text) => Array.from(text.toLowerCase().matchAll(termPattern)));
  for (const [term] of words) {
    if (terms.size === maxQueryTerms) break;
    terms.add(term);
  }
  return terms.size === 0 ? null : Array.from(terms, (term) => `"${term}"`).join(" OR ");
}

function exchangeStart(messages: ReadonlyArray<ChatMessage>, index: number) {
  return messages[index]?.role === "assistant" && messages[index - 1]?.role === "user"
    ? index - 1
    : index;
}

function exchangeAt(messages: ReadonlyArray<ChatMessage>, start: number) {
  const [first, next] = messages.slice(start, start + 2);
  if (!first) return [];
  return first.role === "user" && next?.role === "assistant" ? [first, next] : [first];
}

export function pickPassages(
  count: TokenCounter,
  messages: ReadonlyArray<ChatMessage>,
  rankedIds: ReadonlyArray<string>,
  maxTokens: number,
) {
  const positions = new Map(messages.map(({ id }, index) => [id, index]));
  const picked = new Map<number, ReadonlyArray<ChatMessage>>();
  let used = 0;
  for (const id of rankedIds) {
    const position = positions.get(id);
    if (position === undefined) continue;
    const start = exchangeStart(messages, position);
    if (picked.has(start)) continue;
    const exchange = exchangeAt(messages, start);
    const tokens = count.messages(exchange);
    if (used + tokens > maxTokens) continue;
    picked.set(start, exchange);
    used += tokens;
  }
  return Array.from(picked.entries())
    .toSorted(([a], [b]) => a - b)
    .map(([, exchange]) => exchange);
}
