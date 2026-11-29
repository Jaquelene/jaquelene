import { Item } from "@jaquelene/ui/item";
import { createFileRoute } from "@tanstack/react-router";
import { useLiveValue } from "#renderer/backend/live-value.ts";
import { describeStatus } from "#renderer/updater/describe-status.ts";
import { UpdateAction } from "#renderer/updater/update-action.tsx";
import { updater } from "#renderer/updater/updater.ts";

export const Route = createFileRoute("/settings/updates")({
  staticData: { title: "Updates" },
  component: Updates,
});

function Updates() {
  const state = useLiveValue(updater);
  if (!state) return null;

  const { installedVersion, status } = state;

  return (
    <Item.Group>
      <Item.Root>
        <Item.Content>
          <div>Jaquelene {status._tag !== "Disabled" && installedVersion}</div>
          <Item.Description className="tabular-nums">{describeStatus(status)}</Item.Description>
        </Item.Content>
        <Item.Control>
          <UpdateAction status={status} />
        </Item.Control>
      </Item.Root>
    </Item.Group>
  );
}
