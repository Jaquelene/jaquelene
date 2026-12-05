import { createFileRoute } from "@tanstack/react-router";
import { providerNames } from "#bridge/providers.ts";
import { openRouter } from "#renderer/providers/openrouter/openrouter.ts";
import { OpenRouterSettings } from "#renderer/providers/openrouter/settings.tsx";
import { loadProviderSettings, ProviderSettings } from "#renderer/providers/provider-settings.tsx";

export const Route = createFileRoute("/settings/providers/openrouter")({
  staticData: { title: providerNames.openrouter },
  loader: () => Promise.all([loadProviderSettings("openrouter"), openRouter.load()]),
  component: OpenRouterPage,
});

function OpenRouterPage() {
  return (
    <ProviderSettings id="openrouter">
      <OpenRouterSettings />
    </ProviderSettings>
  );
}
