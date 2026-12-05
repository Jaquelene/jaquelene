import { Item } from "@jaquelene/ui/item";
import { createFileRoute } from "@tanstack/react-router";
import { AccessLevel, assistantAccess } from "#bridge/approvals.ts";
import { accessLevelDescriptions, accessLevelLabels } from "#renderer/assistant/access-level.ts";
import { SettingSelect } from "#renderer/settings/setting-item.tsx";
import { useSetting } from "#renderer/settings/settings-scope.tsx";

export const Route = createFileRoute("/settings/assistant/access")({
  staticData: { title: "Assistant access" },
  component: AssistantAccess,
});

function AssistantAccess() {
  const access = useSetting(assistantAccess).value;

  return (
    <Item.Group>
      <SettingSelect
        setting={assistantAccess}
        label="Access"
        description={accessLevelDescriptions[access]}
        options={AccessLevel.literals}
        getLabel={(level) => accessLevelLabels[level]}
      />
    </Item.Group>
  );
}
