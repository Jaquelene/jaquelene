import type { ComponentType } from "react";
import type { ProviderId } from "#bridge/providers.ts";
import { OpenRouterLogo } from "#renderer/providers/openrouter/logo.tsx";

const logos: Record<ProviderId, ComponentType> = {
  openrouter: OpenRouterLogo,
};

export function ProviderLogo({ id }: { id: ProviderId }) {
  const Logo = logos[id];
  return <Logo />;
}
