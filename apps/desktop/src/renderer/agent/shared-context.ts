import type { AgentContext } from "#bridge/agent.ts";

export interface SharedContext {
  readonly context: AgentContext;
  readonly name: string;
  readonly persist?: () => Promise<void>;
}

export function contextKey(context: AgentContext) {
  return context._tag === "CampaignDocument"
    ? `${context._tag}:${context.campaignId}:${context.id}`
    : `${context._tag}:${context.id}`;
}
