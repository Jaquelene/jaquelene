import { Item } from "@jaquelene/ui/item";
import { Switch } from "@jaquelene/ui/switch";
import { canUse, ChatKind, defaultTurnedOffProviders, modelRules } from "#bridge/chats.ts";
import type { ProviderId } from "#bridge/providers.ts";
import { chatKindLabels } from "#renderer/chats/chat-kind-labels.ts";
import { setProviderUse, turnedOffProviders } from "#renderer/providers/turned-off-providers.ts";
import { useStore } from "#renderer/store.ts";

export function ProviderUseSettings({ id }: { id: ProviderId }) {
  const turnedOff = useStore(turnedOffProviders) ?? defaultTurnedOffProviders;

  return (
    <Item.Section>
      <Item.SectionTitle>Use in</Item.SectionTitle>
      <Item.Group>
        {ChatKind.literals.map((kind) => {
          const isSupported = modelRules[kind].providers.includes(id);
          return (
            <Item.Root key={kind}>
              <Item.Content>
                <Item.Label>{chatKindLabels[kind]}</Item.Label>
                {!isSupported && <Item.Description>Not supported</Item.Description>}
              </Item.Content>
              <Item.Control>
                <Switch
                  checked={canUse(kind, id, turnedOff)}
                  disabled={!isSupported}
                  onCheckedChange={(isOn) => setProviderUse(kind, id, isOn)}
                />
              </Item.Control>
            </Item.Root>
          );
        })}
      </Item.Group>
    </Item.Section>
  );
}
