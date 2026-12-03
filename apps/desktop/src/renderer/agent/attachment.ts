import type { AgentAttachment } from "#bridge/agent.ts";

export interface Attachment {
  readonly target: AgentAttachment;
  readonly name: string;
  readonly persist?: () => Promise<void>;
}

export function attachmentKey(target: AgentAttachment) {
  return target._tag === "KnowledgeDocument"
    ? `${target._tag}:${target.campaignId}:${target.id}`
    : `${target._tag}:${target.id}`;
}
