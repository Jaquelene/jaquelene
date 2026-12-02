import { Item } from "@jaquelene/ui/item";
import { createFileRoute } from "@tanstack/react-router";
import { CodexSettings } from "#renderer/providers/codex/settings.tsx";
import { openRouter } from "#renderer/providers/openrouter/openrouter.ts";
import { OpenRouterSettings } from "#renderer/providers/openrouter/settings.tsx";

export const Route = createFileRoute("/settings/providers")({
  staticData: { title: "Providers" },
  preload: false,
  loader: openRouter.load,
  component: ProviderSettings,
});

function ProviderSettings() {
  return (
    <Item.Sections>
      <OpenRouterSettings />
      <CodexSettings />
    </Item.Sections>
  );
}
