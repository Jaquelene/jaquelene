import { useEffect, useEffectEvent } from "react";

const hosts: (() => void)[] = [];

export function toggleFrontmostAssistant() {
  const toggle = hosts.at(-1);
  toggle?.();
  return toggle !== undefined;
}

export function useAssistantHost(toggleAssistant: () => void, isActive = true) {
  const toggle = useEffectEvent(toggleAssistant);

  useEffect(() => {
    if (!isActive) return;
    const host = () => toggle();
    hosts.push(host);
    return () => {
      hosts.splice(hosts.indexOf(host), 1);
    };
  }, [isActive]);
}
