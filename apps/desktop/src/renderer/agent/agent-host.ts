import { useEffect, useEffectEvent } from "react";

const hosts: (() => void)[] = [];

export function toggleFrontmostAgent() {
  const toggle = hosts.at(-1);
  toggle?.();
  return toggle !== undefined;
}

export function useAgentHost(toggleAgent: () => void) {
  const toggle = useEffectEvent(toggleAgent);

  useEffect(() => {
    const host = () => toggle();
    hosts.push(host);
    return () => {
      hosts.splice(hosts.indexOf(host), 1);
    };
  }, []);
}
