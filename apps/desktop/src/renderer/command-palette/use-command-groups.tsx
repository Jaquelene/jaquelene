import Add01Icon from "@hugeicons-pro/core-stroke-rounded/Add01Icon";
import CompassIcon from "@hugeicons-pro/core-stroke-rounded/CompassIcon";
import Note01Icon from "@hugeicons-pro/core-stroke-rounded/Note01Icon";
import NoteAddIcon from "@hugeicons-pro/core-stroke-rounded/NoteAddIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import type { CommandGroup } from "@jaquelene/ui/command-list";
import { useNavigate } from "@tanstack/react-router";
import { getDocumentName } from "#bridge/documents.ts";
import { chats } from "#renderer/chats/chats.ts";
import type { CommandPaletteMode } from "#renderer/command-palette/command-palette-state.ts";
import { documents } from "#renderer/documents/documents.ts";
import { useOpenNewDocument } from "#renderer/documents/use-open-new-document.ts";
import { search } from "#renderer/search.ts";
import { openSettings } from "#renderer/settings/settings-dialog-state.ts";
import { settingsPages, settingsSections } from "#renderer/settings/settings-pages.ts";
import { useStore } from "#renderer/store.ts";

const recentLimit = 5;

function withItems(groups: CommandGroup[]) {
  return groups.filter(({ items }) => items.length > 0);
}

export function useCommandGroups(mode: CommandPaletteMode, query: string): CommandGroup[] {
  const navigate = useNavigate();
  const openNewDocument = useOpenNewDocument();

  const documentCommands = (useStore(documents) ?? []).map((document) => ({
    id: document.id,
    label: getDocumentName(document),
    icon: <HugeiconsIcon icon={Note01Icon} />,
    run: () =>
      void navigate({ to: "/library/documents/$documentId", params: { documentId: document.id } }),
  }));
  const campaignCommands = (useStore(chats) ?? []).map((campaign) => ({
    id: campaign.id,
    label: campaign.title,
    icon: <HugeiconsIcon icon={CompassIcon} />,
    run: () => void navigate({ to: "/campaigns/$campaignId", params: { campaignId: campaign.id } }),
  }));
  const actions = [
    {
      id: "new-campaign",
      label: "New campaign",
      icon: <HugeiconsIcon icon={Add01Icon} />,
      run: () => void navigate({ to: "/campaigns/new" }),
    },
    {
      id: "new-document",
      label: "New document",
      icon: <HugeiconsIcon icon={NoteAddIcon} />,
      run: () => void openNewDocument(),
    },
  ];
  const settings = settingsSections.flatMap(({ pages }) =>
    pages.map((id) => ({
      id: `settings-${id}`,
      label: settingsPages[id].label,
      icon: <HugeiconsIcon icon={settingsPages[id].icon} />,
      run: () => void openSettings(id),
    })),
  );

  if (mode === "create") {
    return withItems([{ items: search(actions, query) }]);
  }
  if (query === "") {
    return withItems([
      { label: "Recent documents", items: documentCommands.slice(0, recentLimit) },
      { label: "Recent campaigns", items: campaignCommands.slice(0, recentLimit) },
      { label: "Actions", items: actions },
    ]);
  }
  return withItems([
    { label: "Documents", items: search(documentCommands, query) },
    { label: "Campaigns", items: search(campaignCommands, query) },
    { label: "Actions", items: search(actions, query) },
    { label: "Settings", items: search(settings, query) },
  ]);
}
