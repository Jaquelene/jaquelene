import { Item } from "@jaquelene/ui/item";
import { CodexSettings } from "#renderer/providers/codex/settings.tsx";
import { OpenRouterSettings } from "#renderer/providers/openrouter/settings.tsx";

export function ProviderSettings() {
  return (
    <Item.Sections>
      <OpenRouterSettings />
      <CodexSettings />
    </Item.Sections>
  );
}
