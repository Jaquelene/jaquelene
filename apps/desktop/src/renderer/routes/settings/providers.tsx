import { Item } from "@jaquelene/ui/item";
import { createFileRoute } from "@tanstack/react-router";
import { HarnessSettings } from "#renderer/providers/harness-settings.tsx";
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
      <HarnessSettings
        id="codex"
        account="ChatGPT plan"
        describeAccount={() => "Uses your ChatGPT plan through Codex"}
      />
      <HarnessSettings
        id="claude"
        account="Claude account"
        describeAccount={(models) =>
          models.every(({ pricing }) => pricing._tag === "Subscription")
            ? "Uses your Claude plan through Claude Code"
            : "Uses your API key through Claude Code, charged per use"
        }
      />
    </Item.Sections>
  );
}
