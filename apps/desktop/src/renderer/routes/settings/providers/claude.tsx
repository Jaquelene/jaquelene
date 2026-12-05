import { createFileRoute } from "@tanstack/react-router";
import { providerNames } from "#bridge/providers.ts";
import { HarnessSettings } from "#renderer/providers/harness-settings.tsx";
import { loadProviderSettings, ProviderSettings } from "#renderer/providers/provider-settings.tsx";

export const Route = createFileRoute("/settings/providers/claude")({
  staticData: { title: providerNames.claude },
  loader: () => loadProviderSettings("claude"),
  component: ClaudePage,
});

function ClaudePage() {
  return (
    <ProviderSettings id="claude">
      <HarnessSettings id="claude" />
    </ProviderSettings>
  );
}
