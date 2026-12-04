import { Item } from "@jaquelene/ui/item";
import { createFileRoute } from "@tanstack/react-router";
import { providerIdsOf } from "#bridge/providers.ts";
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
      {providerIdsOf("harness").map((id) => (
        <HarnessSettings key={id} id={id} />
      ))}
    </Item.Sections>
  );
}
