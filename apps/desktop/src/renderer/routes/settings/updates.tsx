import { Item } from "@jaquelene/ui/item";
import { createFileRoute } from "@tanstack/react-router";
import { describeStatus } from "#renderer/updates/describe-status.ts";
import { UpdateAction } from "#renderer/updates/update-action.tsx";
import { useUpdates } from "#renderer/updates/use-updates.ts";

export const Route = createFileRoute("/settings/updates")({
  staticData: { title: "Updates" },
  component: Updates,
});

function Updates() {
  const updates = useUpdates();
  if (!updates) return null;

  const { installedVersion, status } = updates;

  return (
    <Item.Group>
      <Item.Root>
        <Item.Content>
          <Item.Label nativeLabel={false} render={<h2 />}>
            Jaquelene {status._tag !== "Disabled" && installedVersion}
          </Item.Label>
          <Item.Description className="tabular-nums">{describeStatus(status)}</Item.Description>
        </Item.Content>
        <Item.Control>
          <UpdateAction status={status} />
        </Item.Control>
      </Item.Root>
    </Item.Group>
  );
}
