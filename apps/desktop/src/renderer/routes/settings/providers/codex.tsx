import { createFileRoute } from "@tanstack/react-router";
import { providerNames } from "#bridge/providers.ts";
import { HarnessSettings } from "#renderer/providers/harness-settings.tsx";
import { loadProviderSettings, ProviderSettings } from "#renderer/providers/provider-settings.tsx";

export const Route = createFileRoute("/settings/providers/codex")({
  staticData: { title: providerNames.codex },
  loader: () => loadProviderSettings("codex"),
  component: CodexPage,
});

function CodexPage() {
  return (
    <ProviderSettings id="codex">
      <HarnessSettings id="codex" />
    </ProviderSettings>
  );
}
