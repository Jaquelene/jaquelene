import { Item } from "@jaquelene/ui/item";
import { StatusPill } from "@jaquelene/ui/status-pill";
import type { Model, Provider, ProviderId } from "#bridge/providers.ts";
import { BrandLogo } from "#renderer/brands/brand-logo.tsx";
import { providers } from "#renderer/providers/providers.ts";
import { useStore } from "#renderer/store.ts";

interface HarnessSettingsProps {
  readonly id: ProviderId;
  readonly account: string;
  readonly describeAccount: (models: ReadonlyArray<Model>) => string;
}

function describe({ name, models }: Provider, { describeAccount }: HarnessSettingsProps) {
  switch (models._tag) {
    case "Loading":
      return "Checking…";
    case "Ready":
      return describeAccount(models.models);
    case "ActionNeeded":
      return models.message;
    case "Failed":
      return <span className="text-danger">Couldn’t reach {name}</span>;
  }
}

export function HarnessSettings(props: HarnessSettingsProps) {
  const provider = useStore(providers)?.find(({ id }) => id === props.id);
  if (!provider) return null;

  return (
    <Item.Section>
      <Item.SectionTitle>
        <BrandLogo brand={provider} />
        {provider.name}
      </Item.SectionTitle>
      <Item.Group>
        <Item.Root>
          <Item.Content>
            <div>{props.account}</div>
            <Item.Description>{describe(provider, props)}</Item.Description>
          </Item.Content>
          {provider.models._tag === "Ready" && (
            <Item.Control>
              <StatusPill className="text-success">Connected</StatusPill>
            </Item.Control>
          )}
        </Item.Root>
      </Item.Group>
    </Item.Section>
  );
}
