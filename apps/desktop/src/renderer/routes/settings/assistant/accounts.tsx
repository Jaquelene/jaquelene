import { Item } from "@jaquelene/ui/item";
import { createFileRoute } from "@tanstack/react-router";
import { HarnessSettings } from "#renderer/providers/harness-settings.tsx";
import { providers } from "#renderer/providers/providers.ts";

export const Route = createFileRoute("/settings/assistant/accounts")({
  staticData: { title: "Assistant accounts" },
  preload: false,
  loader: providers.load,
  component: AssistantAccounts,
});

function AssistantAccounts() {
  return (
    <Item.Sections>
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
