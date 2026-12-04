import { Item } from "@jaquelene/ui/item";
import { createFileRoute } from "@tanstack/react-router";
import { AccessLevel } from "#bridge/approvals.ts";
import {
  accessLevel,
  accessLevelDescriptions,
  accessLevelLabels,
  loadAccessLevel,
} from "#renderer/assistant/access-level.ts";
import { PreferenceSelectItem } from "#renderer/preferences/preference-select-item.tsx";
import { useStore } from "#renderer/store.ts";

export const Route = createFileRoute("/settings/assistant/access")({
  staticData: { title: "Assistant access" },
  preload: false,
  loader: loadAccessLevel,
  component: AssistantAccess,
});

function AssistantAccess() {
  return (
    <Item.Group>
      <PreferenceSelectItem
        preference={accessLevel}
        label="Access"
        description={accessLevelDescriptions[useStore(accessLevel)]}
        options={AccessLevel.literals}
        getLabel={(level) => accessLevelLabels[level]}
      />
    </Item.Group>
  );
}
