import { Item } from "@jaquelene/ui/item";
import { Switch } from "@jaquelene/ui/switch";
import { canUse, ChatKind, supports } from "#bridge/chats.ts";
import type { ProviderId } from "#bridge/providers.ts";
import { chatKindLabels } from "#renderer/chats/chat-kind-labels.ts";
import { setProviderUse, useTurnedOffProviders } from "#renderer/providers/turned-off-providers.ts";

interface Props {
  id: ProviderId;
  kind: ChatKind;
}

function ProviderUseItem({ id, kind }: Props) {
  const turnedOff = useTurnedOffProviders(kind);
  const isSupported = supports(kind, id);

  return (
    <Item.Root>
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
}

export function ProviderUseSettings({ id }: { id: ProviderId }) {
  return (
    <Item.Section>
      <Item.SectionTitle>Use in</Item.SectionTitle>
      <Item.Group>
        {ChatKind.literals.map((kind) => (
          <ProviderUseItem key={kind} id={id} kind={kind} />
        ))}
      </Item.Group>
    </Item.Section>
  );
}
