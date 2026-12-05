import FilePlusIcon from "@hugeicons-pro/core-stroke-rounded/FilePlusIcon";
import PencilEdit02Icon from "@hugeicons-pro/core-stroke-rounded/PencilEdit02Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import type { CommandGroup } from "@jaquelene/ui/command-list";
import { useNavigate } from "@tanstack/react-router";
import type { CommandPaletteMode } from "#bridge/command-palette.ts";
import { SearchKind } from "#bridge/search-index.ts";
import { search } from "#bridge/search.ts";
import { assistantChats } from "#renderer/assistant/assistant-chats.ts";
import { campaignIcon } from "#renderer/campaigns/campaign-icon.ts";
import { campaigns } from "#renderer/campaigns/campaigns.ts";
import { searchKinds, useTargetCommand } from "#renderer/command-palette/search-kinds.tsx";
import { useCollapsed } from "#renderer/command-palette/use-collapsed.tsx";
import { useSearchResults } from "#renderer/command-palette/use-search-results.ts";
import { documents } from "#renderer/documents/documents.ts";
import { useOpenNewDocument } from "#renderer/documents/use-open-new-document.ts";
import { useFolderPath } from "#renderer/files/folders.ts";
import { scenarioIcon } from "#renderer/scenarios/scenario-icon.ts";
import { useOpenNewScenario } from "#renderer/scenarios/use-open-new-scenario.ts";
import { SettingsPageIcon } from "#renderer/settings/settings-page-icon.tsx";
import { settingsSections } from "#renderer/settings/settings-sections.ts";
import { useSortedByVisit } from "#renderer/visits.ts";

function withItems(groups: CommandGroup[]) {
  return groups.filter(({ items }) => items.length > 0);
}

export function useCommandGroups(mode: CommandPaletteMode, query: string): CommandGroup[] {
  const navigate = useNavigate();
  const openNewDocument = useOpenNewDocument();
  const openNewScenario = useOpenNewScenario();
  const toCommand = useTargetCommand();

  const folderPath = useFolderPath();
  const documentList = useSortedByVisit(documents);
  const documentCommands = documentList.map(({ id, name, folderId }) =>
    toCommand("document", { id, title: name, detail: folderPath(folderId) }),
  );
  const campaignCommands = useSortedByVisit(campaigns).map((campaign) =>
    toCommand("campaign", campaign),
  );
  const assistantChatCommands = useSortedByVisit(assistantChats).map((chat) =>
    toCommand("assistant", chat),
  );
  const collapsedDocuments = useCollapsed("documents", documentCommands);
  const collapsedCampaigns = useCollapsed("campaigns", campaignCommands);
  const collapsedAssistantChats = useCollapsed("assistant-chats", assistantChatCommands);
  const results = useSearchResults(mode === "create" ? "" : query);
  const actions = [
    {
      id: "new-campaign",
      label: "New campaign",
      icon: <HugeiconsIcon icon={campaignIcon} />,
      run: () => void navigate({ to: "/campaigns/new" }),
    },
    {
      id: "new-scenario",
      label: "New scenario",
      icon: <HugeiconsIcon icon={scenarioIcon} />,
      run: () => void openNewScenario(),
    },
    {
      id: "new-document",
      label: "New document",
      icon: <HugeiconsIcon icon={FilePlusIcon} />,
      run: () => void openNewDocument(),
    },
    {
      id: "new-assistant-chat",
      label: "New assistant chat",
      icon: <HugeiconsIcon icon={PencilEdit02Icon} />,
      run: () => void navigate({ to: "/assistant/new" }),
    },
  ];

  if (mode === "create") {
    return withItems([{ items: search(actions, query) }]);
  }
  if (query === "" && mode === "campaigns") {
    return withItems([
      { label: searchKinds.campaign.group, items: campaignCommands },
      { label: searchKinds.document.group, items: collapsedDocuments },
      { label: searchKinds.assistant.group, items: collapsedAssistantChats },
      { label: "Actions", items: actions },
    ]);
  }
  if (query === "") {
    return withItems([
      { label: searchKinds.document.group, items: collapsedDocuments },
      { label: searchKinds.campaign.group, items: collapsedCampaigns },
      { label: searchKinds.assistant.group, items: collapsedAssistantChats },
      { label: "Actions", items: actions },
    ]);
  }

  const folders = new Map(documentList.map(({ id, folderId }) => [id, folderPath(folderId)]));
  const settings = settingsSections.flatMap((section) =>
    section.pages.map((page) => ({
      id: page.to,
      label: `${section.label} › ${page.label}`,
      icon: <SettingsPageIcon page={page} />,
      run: () => void navigate({ to: page.to }),
    })),
  );
  return withItems([
    ...SearchKind.literals.map((kind) => ({
      label: searchKinds[kind].group,
      items: results
        .filter((result) => result.kind === kind)
        .map(({ id, title, snippet }) =>
          toCommand(kind, { id, title, detail: snippet ?? folders.get(id) }),
        ),
    })),
    { label: "Actions", items: search(actions, query) },
    { label: "Settings", items: search(settings, query) },
  ]);
}
