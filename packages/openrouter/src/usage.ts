import { Schema } from "effect";
import { optional } from "./optional.ts";

export const ApiUsage = Schema.Struct({
  prompt_tokens: optional(Schema.Number),
  prompt_tokens_details: optional(
    Schema.Struct({
      cached_tokens: optional(Schema.Number),
      cache_write_tokens: optional(Schema.Number),
    }),
  ),
  completion_tokens: optional(Schema.Number),
  completion_tokens_details: optional(Schema.Struct({ reasoning_tokens: optional(Schema.Number) })),
  cost: optional(Schema.Number),
  is_byok: optional(Schema.Boolean),
  cost_details: optional(Schema.Struct({ upstream_inference_cost: optional(Schema.Number) })),
});

function readCost({ cost = null, is_byok, cost_details }: typeof ApiUsage.Type) {
  if (!is_byok) return cost;
  const upstreamCost = cost_details?.upstream_inference_cost ?? null;
  return cost === null || upstreamCost === null ? null : cost + upstreamCost;
}

export function readUsage(usage: typeof ApiUsage.Type) {
  return {
    inputTokens: usage.prompt_tokens ?? null,
    cachedInputTokens: usage.prompt_tokens_details?.cached_tokens ?? null,
    cacheWriteTokens: usage.prompt_tokens_details?.cache_write_tokens ?? null,
    outputTokens: usage.completion_tokens ?? null,
    reasoningTokens: usage.completion_tokens_details?.reasoning_tokens ?? null,
    cost: readCost(usage),
  };
}
