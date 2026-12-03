import type { AgentContext } from "#bridge/agent.ts";

export interface SharedContext {
  readonly context: AgentContext;
  readonly persist?: () => Promise<void>;
}

export function contextKey({ _tag, id }: AgentContext) {
  return `${_tag}:${id}`;
}
