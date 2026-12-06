import FilePlusIcon from "@hugeicons-pro/core-stroke-rounded/FilePlusIcon";
import PencilEdit02Icon from "@hugeicons-pro/core-stroke-rounded/PencilEdit02Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import type { CommandGroup } from "@jaquelene/ui/command-list";
import { useNavigate } from "@tanstack/react-router";
import { useMemo } from "react";
import type { CommandPaletteMode } from "#bridge/command-palette.ts";
import { search } from "#bridge/search.ts";
import { assistantChats } from "#renderer/assistant/assistant-chats.ts";
import { campaignIcon } from "#renderer/campaigns/campaign-icon.ts";
import { campaigns } from "#renderer/campaigns/campaigns.ts";
import {
  filesGroup,
  searchGroups,
  searchKinds,
  useTargetCommand,
} from "#renderer/command-palette/search-kinds.tsx";
import { useCollapsed } from "#renderer/command-palette/use-collapsed.tsx";
import { useSearchResults } from "#renderer/command-palette/use-search-results.ts";
import { documents } from "#renderer/documents/documents.ts";
import { useOpenNewDocument } from "#renderer/documents/use-open-new-document.ts";
import { folders, useFolderPath } from "#renderer/files/folders.ts";
import { imageFiles } from "#renderer/images/images.ts";
import { scenarioIcon } from "#renderer/scenarios/scenario-icon.ts";
import { useOpenNewScenario } from "#renderer/scenarios/use-open-new-scenario.ts";
import { SettingsPageIcon } from "#renderer/settings/settings-page-icon.tsx";
import { settingsSections } from "#renderer/settings/settings-sections.ts";
import { useStore } from "#renderer/store.ts";
import { sortByVisit, useSortedByVisit, useVisits } from "#renderer/visits.ts";

function withItems(groups: CommandGroup[]) {
  return groups.filter(({ items }) => items.length > 0);
}

export function useCommandGroups(mode: CommandPaletteMode, query: string): CommandGroup[] {
  const navigate = useNavigate();
  const openNewDocument = useOpenNewDocument();
  const openNewScenario = useOpenNewScenario();
  const toCommand = useTargetCommand();

  const folderPath = useFolderPath();
  const visits = useVisits();
  const visited = new Set(visits);
  const documentList = useStore(documents);
  const folderList = useStore(folders);
  const imageList = useStore(imageFiles);
  const fileTargets = useMemo(
    () => [
      ...(documentList ?? []).map(({ id, name, folderId }) => ({
        kind: "document" as const,
        id,
        title: name,
        detail: folderPath(folderId),
      })),
      ...(folderList ?? []).map(({ id, name, parentId }) => ({
        kind: "folder" as const,
        id,
        title: name,
        detail: folderPath(parentId),
      })),
      ...(imageList ?? []).map(({ id, name, folderId }) => ({
        kind: "image" as const,
        id,
        title: name,
        detail: folderPath(folderId),
      })),
    ],
    [documentList, folderList, imageList, folderPath],
  );
  const fileCommands = sortByVisit(
    fileTargets.filter(({ kind, id }) => kind !== "image" || visited.has(id)),
    visits,
  ).map(({ kind, ...target }) => toCommand(kind, target));
  const campaignCommands = useSortedByVisit(campaigns).map((campaign) =>
    toCommand("campaign", campaign),
  );
  const assistantChatCommands = useSortedByVisit(assistantChats).map((chat) =>
    toCommand("assistant", chat),
  );
  const collapsedFiles = useCollapsed("files", fileCommands);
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
      { label: filesGroup, items: collapsedFiles },
      { label: searchKinds.assistant.group, items: collapsedAssistantChats },
      { label: "Actions", items: actions },
    ]);
  }
  if (query === "") {
    return withItems([
      { label: filesGroup, items: collapsedFiles },
      { label: searchKinds.campaign.group, items: collapsedCampaigns },
      { label: searchKinds.assistant.group, items: collapsedAssistantChats },
      { label: "Actions", items: actions },
    ]);
  }

  const locations = new Map(fileTargets.map(({ id, detail }) => [id, detail]));
  const settings = settingsSections.flatMap((section) =>
    section.pages.map((page) => ({
      id: page.to,
      label: `${section.label} › ${page.label}`,
      icon: <SettingsPageIcon page={page} />,
      run: () => void navigate({ to: page.to }),
    })),
  );
  return withItems([
    ...searchGroups.map((group) => ({
      label: group,
      items: results
        .filter(({ kind }) => searchKinds[kind].group === group)
        .map(({ kind, id, title, snippet }) =>
          toCommand(kind, { id, title, detail: snippet ?? locations.get(id) }),
        ),
    })),
    { label: "Actions", items: search(actions, query) },
    { label: "Settings", items: search(settings, query) },
  ]);
}
