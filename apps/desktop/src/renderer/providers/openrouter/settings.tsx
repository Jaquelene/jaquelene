import { Item } from "@jaquelene/ui/item";
import { openRouterZeroDataRetention } from "#bridge/openrouter.ts";
import { PreferenceSwitchItem } from "#renderer/preferences/preference-switch-item.tsx";
import { KeyItem } from "#renderer/providers/openrouter/key-item.tsx";
import { openRouter } from "#renderer/providers/openrouter/openrouter.ts";
import { settingStore } from "#renderer/settings/setting-store.ts";
import { useStore } from "#renderer/store.ts";

const zeroDataRetention = settingStore(openRouterZeroDataRetention);

export function OpenRouterSettings() {
  const connection = useStore(openRouter);
  if (!connection) return null;

  return (
    <Item.Section>
      <Item.Group>
        <KeyItem connection={connection} />
        <PreferenceSwitchItem
          preference={zeroDataRetention}
          label="Zero data retention"
          description="Avoid models that store your campaigns"
        />
      </Item.Group>
    </Item.Section>
  );
}
