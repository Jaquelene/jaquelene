import { Item } from "@jaquelene/ui/item";
import { Switch } from "@jaquelene/ui/switch";
import { useOpenRouterAction } from "#renderer/providers/openrouter/openrouter.ts";

export function ZeroDataRetentionItem({ enabled }: { enabled: boolean }) {
  const { pending, error, run } = useOpenRouterAction("Couldn’t save this setting. Try again.");

  return (
    <Item.Root>
      <Item.Content>
        <Item.Label>Zero data retention</Item.Label>
        <Item.Description>
          {error ? (
            <span className="text-danger">{error}</span>
          ) : (
            "Avoid models that store your campaigns"
          )}
        </Item.Description>
      </Item.Content>
      <Item.Control>
        <Switch
          checked={enabled}
          disabled={pending}
          onCheckedChange={(checked) =>
            run((backend) => backend.SetOpenRouterZeroDataRetention({ enabled: checked }))
          }
        />
      </Item.Control>
    </Item.Root>
  );
}
