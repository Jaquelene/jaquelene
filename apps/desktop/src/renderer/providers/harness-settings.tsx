import { Item } from "@jaquelene/ui/item";
import { StatusPill } from "@jaquelene/ui/status-pill";
import type { Model, Provider, ProviderIdOf } from "#bridge/providers.ts";
import { BrandLogo } from "#renderer/brands/brand-logo.tsx";
import { providers } from "#renderer/providers/providers.ts";
import { useStore } from "#renderer/store.ts";

type HarnessId = ProviderIdOf<"harness">;

interface Account {
  readonly label: string;
  readonly describe: (models: ReadonlyArray<Model>) => string;
}

const accounts: Record<HarnessId, Account> = {
  codex: { label: "ChatGPT plan", describe: () => "Uses your ChatGPT plan through Codex" },
  claude: {
    label: "Claude account",
    describe: (models) =>
      models.every(({ pricing }) => pricing._tag === "Subscription")
        ? "Uses your Claude plan through Claude Code"
        : "Uses your API key through Claude Code, charged per use",
  },
};

function describe({ name, models }: Provider, account: Account) {
  switch (models._tag) {
    case "Loading":
      return "Checking…";
    case "Ready":
      return account.describe(models.models);
    case "ActionNeeded":
      return models.message;
    case "Failed":
      return <span className="text-danger">Couldn’t reach {name}</span>;
  }
}

export function HarnessSettings({ id }: { id: HarnessId }) {
  const provider = useStore(providers)?.find((known) => known.id === id);
  if (!provider) return null;
  const account = accounts[id];

  return (
    <Item.Section>
      <Item.SectionTitle>
        <BrandLogo brand={provider} />
        {provider.name}
      </Item.SectionTitle>
      <Item.Group>
        <Item.Root>
          <Item.Content>
            <div>{account.label}</div>
            <Item.Description>{describe(provider, account)}</Item.Description>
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
