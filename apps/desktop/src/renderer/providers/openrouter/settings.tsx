import { Item } from "@jaquelene/ui/item";
import { BrandLogo } from "#renderer/brands/brand-logo.tsx";
import { KeyItem } from "#renderer/providers/openrouter/key-item.tsx";
import { openRouter, openRouterBrand } from "#renderer/providers/openrouter/openrouter.ts";
import { ZeroDataRetentionItem } from "#renderer/providers/openrouter/zero-data-retention-item.tsx";
import { useStore } from "#renderer/store.ts";

export function OpenRouterSettings() {
  const state = useStore(openRouter);
  if (!state) return null;

  return (
    <Item.Section>
      <Item.SectionTitle>
        <BrandLogo brand={openRouterBrand} />
        {openRouterBrand.name}
      </Item.SectionTitle>
      <Item.Group>
        <KeyItem connection={state.connection} />
        <ZeroDataRetentionItem enabled={state.zeroDataRetention} />
      </Item.Group>
    </Item.Section>
  );
}
