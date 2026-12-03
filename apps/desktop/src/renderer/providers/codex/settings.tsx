import { Item } from "@jaquelene/ui/item";
import { StatusPill } from "@jaquelene/ui/status-pill";
import type { ModelsState } from "#bridge/providers.ts";
import { BrandLogo } from "#renderer/brands/brand-logo.tsx";
import { providers } from "#renderer/providers/providers.ts";
import { useStore } from "#renderer/store.ts";

function describe(models: ModelsState) {
  switch (models._tag) {
    case "Loading":
      return "Checking…";
    case "Ready":
      return "Uses your ChatGPT plan through Codex";
    case "ActionNeeded":
      return models.message;
    case "Failed":
      return <span className="text-danger">Couldn’t reach Codex</span>;
  }
}

export function CodexSettings() {
  const codex = useStore(providers)?.find(({ id }) => id === "codex");
  if (!codex) return null;

  return (
    <Item.Section>
      <Item.SectionTitle>
        <BrandLogo brand={codex} />
        {codex.name}
      </Item.SectionTitle>
      <Item.Group>
        <Item.Root>
          <Item.Content>
            <div>ChatGPT plan</div>
            <Item.Description>{describe(codex.models)}</Item.Description>
          </Item.Content>
          {codex.models._tag === "Ready" && (
            <Item.Control>
              <StatusPill className="text-success">Connected</StatusPill>
            </Item.Control>
          )}
        </Item.Root>
      </Item.Group>
    </Item.Section>
  );
}
