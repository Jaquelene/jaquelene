import { useEffect, useEffectEvent } from "react";
import { createStore } from "#renderer/store.ts";

interface AgentHost {
  readonly showAgent: () => void;
  readonly toggleAgent: () => void;
}

export const panelChatId = createStore<string | null>(null);

const hosts: AgentHost[] = [];

export function frontmostAgentHost(): AgentHost | undefined {
  return hosts.at(-1);
}

export function useAgentHost({ showAgent, toggleAgent }: AgentHost) {
  const show = useEffectEvent(showAgent);
  const toggle = useEffectEvent(toggleAgent);

  useEffect(() => {
    const host: AgentHost = { showAgent: () => show(), toggleAgent: () => toggle() };
    hosts.push(host);
    return () => {
      hosts.splice(hosts.indexOf(host), 1);
    };
  }, []);
}
