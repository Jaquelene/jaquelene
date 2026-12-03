import type { AgentContext } from "#bridge/agent.ts";

export interface SharedContext {
  readonly key: string;
  readonly context: AgentContext;
  readonly name: string;
}

export function shareDocument(id: string, name: string): SharedContext {
  return { key: `document:${id}`, context: { _tag: "Document", id }, name };
}

export function shareCampaign(id: string, name: string): SharedContext {
  return { key: `campaign:${id}`, context: { _tag: "Campaign", id }, name };
}
