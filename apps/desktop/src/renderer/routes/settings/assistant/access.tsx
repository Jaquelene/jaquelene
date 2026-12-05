import { Item } from "@jaquelene/ui/item";
import { createFileRoute } from "@tanstack/react-router";
import { AccessLevel } from "#bridge/approvals.ts";
import {
  accessLevel,
  accessLevelDescriptions,
  accessLevelLabels,
} from "#renderer/assistant/access-level.ts";
import { PreferenceSelectItem } from "#renderer/preferences/preference-select-item.tsx";
import { loadSettings } from "#renderer/settings/setting-store.ts";
import { useStore } from "#renderer/store.ts";

export const Route = createFileRoute("/settings/assistant/access")({
  staticData: { title: "Assistant access" },
  loader: loadSettings,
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
