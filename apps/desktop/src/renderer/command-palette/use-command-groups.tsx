import Add01Icon from "@hugeicons-pro/core-stroke-rounded/Add01Icon";
import CompassIcon from "@hugeicons-pro/core-stroke-rounded/CompassIcon";
import FilePlusIcon from "@hugeicons-pro/core-stroke-rounded/FilePlusIcon";
import Navigation03Icon from "@hugeicons-pro/core-stroke-rounded/Navigation03Icon";
import PencilEdit02Icon from "@hugeicons-pro/core-stroke-rounded/PencilEdit02Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import type { CommandGroup } from "@jaquelene/ui/command-list";
import { useNavigate } from "@tanstack/react-router";
import { assistantChatLink, assistantChats } from "#renderer/assistant/assistant-chats.ts";
import { campaignLink, campaigns } from "#renderer/campaigns/campaigns.ts";
import type { CommandPaletteMode } from "#renderer/command-palette/command-palette-state.ts";
import { toDocumentCommand } from "#renderer/documents/document-command.tsx";
import { documentLink, documents } from "#renderer/documents/documents.ts";
import { useOpenNewDocument } from "#renderer/documents/use-open-new-document.ts";
import { search } from "#renderer/search.ts";
import { settingsSections } from "#renderer/settings/settings-sections.ts";
import { useStore } from "#renderer/store.ts";
import { byRecentVisit, visits } from "#renderer/visits.ts";

const recentLimit = 5;

function withItems(groups: CommandGroup[]) {
  return groups.filter(({ items }) => items.length > 0);
}

export function useCommandGroups(mode: CommandPaletteMode, query: string): CommandGroup[] {
  const navigate = useNavigate();
  const openNewDocument = useOpenNewDocument();
  const visited = useStore(visits);

  const documentCommands = byRecentVisit(useStore(documents) ?? [], visited).map((document) =>
    toDocumentCommand(document, () => void navigate(documentLink(document.id))),
  );
  const campaignCommands = byRecentVisit(useStore(campaigns) ?? [], visited).map((campaign) => ({
    id: campaign.id,
    label: campaign.title,
    icon: <HugeiconsIcon icon={CompassIcon} />,
    run: () => void navigate(campaignLink(campaign.id)),
  }));
  const assistantChatCommands = byRecentVisit(useStore(assistantChats) ?? [], visited).map(
    (chat) => ({
      id: chat.id,
      label: chat.title,
      icon: <HugeiconsIcon icon={Navigation03Icon} />,
      run: () => void navigate(assistantChatLink(chat.id)),
    }),
  );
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
  const settings = settingsSections.flatMap((section) =>
    section.pages.map(({ to, label, icon }) => ({
      id: to,
      label: `${section.label} › ${label}`,
      icon: <HugeiconsIcon icon={icon} />,
      run: () => void navigate({ to }),
    })),
  );

  if (mode === "create") {
    return withItems([{ items: search(actions, query) }]);
  }
  if (query === "" && mode === "campaigns") {
    return withItems([
      { label: "Campaigns", items: campaignCommands },
      { label: "Recent documents", items: documentCommands.slice(0, recentLimit) },
      { label: "Actions", items: actions },
    ]);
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
    { label: "Assistant chats", items: search(assistantChatCommands, query) },
    { label: "Actions", items: search(actions, query) },
    { label: "Settings", items: search(settings, query) },
  ]);
}
