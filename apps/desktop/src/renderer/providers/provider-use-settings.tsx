import { Item } from "@jaquelene/ui/item";
import { Switch } from "@jaquelene/ui/switch";
import { canUse, ChatKind, supports, turnedOffProviders } from "#bridge/chats.ts";
import type { ProviderId } from "#bridge/providers.ts";
import { chatKindLabels } from "#renderer/chats/chat-kind-labels.ts";
import { useSetting } from "#renderer/settings/settings-scope.tsx";

interface Props {
  id: ProviderId;
  kind: ChatKind;
}

function ProviderUseItem({ id, kind }: Props) {
  const { value: turnedOff, set } = useSetting(turnedOffProviders[kind]);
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
          onCheckedChange={(isOn) => {
            const others = turnedOff.filter((provider) => provider !== id);
            set(isOn ? others : [...others, id]);
          }}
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
