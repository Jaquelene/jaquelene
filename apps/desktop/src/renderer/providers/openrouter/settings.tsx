import { Item } from "@jaquelene/ui/item";
import { openRouterZeroDataRetention } from "#bridge/openrouter.ts";
import { KeyItem } from "#renderer/providers/openrouter/key-item.tsx";
import { openRouter } from "#renderer/providers/openrouter/openrouter.ts";
import { SettingSwitch } from "#renderer/settings/setting-item.tsx";
import { useStore } from "#renderer/store.ts";

export function OpenRouterSettings() {
  const connection = useStore(openRouter);
  if (!connection) return null;

  return (
    <Item.Section>
      <Item.Group>
        <KeyItem connection={connection} />
        <SettingSwitch
          setting={openRouterZeroDataRetention}
          label="Zero data retention"
          description="Avoid models that store your campaigns"
        />
      </Item.Group>
    </Item.Section>
  );
}
