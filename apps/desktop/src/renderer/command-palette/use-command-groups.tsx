import Add01Icon from "@hugeicons-pro/core-stroke-rounded/Add01Icon";
import FilePlusIcon from "@hugeicons-pro/core-stroke-rounded/FilePlusIcon";
import Navigation03Icon from "@hugeicons-pro/core-stroke-rounded/Navigation03Icon";
import PencilEdit02Icon from "@hugeicons-pro/core-stroke-rounded/PencilEdit02Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import type { CommandGroup } from "@jaquelene/ui/command-list";
import { useNavigate } from "@tanstack/react-router";
import type { CommandPaletteMode } from "#bridge/command-palette.ts";
import { search } from "#bridge/search.ts";
import { assistantChatLink, assistantChats } from "#renderer/assistant/assistant-chats.ts";
import { campaignIcon } from "#renderer/campaigns/campaign-icon.ts";
import { campaignLink, campaigns } from "#renderer/campaigns/campaigns.ts";
import { searchKinds } from "#renderer/command-palette/search-kinds.ts";
import { useCollapsed } from "#renderer/command-palette/use-collapsed.tsx";
import { useSearchResults } from "#renderer/command-palette/use-search-results.ts";
import { toDocumentCommand } from "#renderer/documents/document-command.tsx";
import { documentLink, documents } from "#renderer/documents/documents.ts";
import { useOpenNewDocument } from "#renderer/documents/use-open-new-document.ts";
import { settingsSections } from "#renderer/settings/settings-sections.ts";
import { useSortedByVisit } from "#renderer/visits.ts";

function withItems(groups: CommandGroup[]) {
  return groups.filter(({ items }) => items.length > 0);
}

export function useCommandGroups(mode: CommandPaletteMode, query: string): CommandGroup[] {
  const navigate = useNavigate();
  const openNewDocument = useOpenNewDocument();

  const documentList = useSortedByVisit(documents);
  const documentCommands = documentList.map((document) =>
    toDocumentCommand(document, () => void navigate(documentLink(document.id))),
  );
  const folders = new Map(documentList.map(({ id, folder }) => [id, folder]));
  const results = useSearchResults(mode === "create" ? "" : query);
  const found = Object.entries(searchKinds).map(([kind, view]) => ({
    label: view.group,
    items: results
      .filter((result) => result.kind === kind)
      .map(({ id, title, snippet }) => {
        const detail = snippet ?? folders.get(id);
        return {
          id,
          label: view.label(title),
          ...(detail && { detail }),
          icon: <HugeiconsIcon icon={view.icon} />,
          run: () => view.open(navigate, id),
        };
      }),
  }));
  const campaignCommands = useSortedByVisit(campaigns).map((campaign) => ({
    id: campaign.id,
    label: campaign.title,
    icon: <HugeiconsIcon icon={campaignIcon} />,
    run: () => void navigate(campaignLink(campaign.id)),
  }));
  const assistantChatCommands = useSortedByVisit(assistantChats).map((chat) => ({
    id: chat.id,
    label: chat.title,
    icon: <HugeiconsIcon icon={Navigation03Icon} />,
    run: () => void navigate(assistantChatLink(chat.id)),
  }));
  const collapsedDocuments = useCollapsed("documents", documentCommands);
  const collapsedCampaigns = useCollapsed("campaigns", campaignCommands);
  const collapsedAssistantChats = useCollapsed("assistant-chats", assistantChatCommands);
  const actions = [
    {
      id: "new-campaign",
      label: "New campaign",
      icon: <HugeiconsIcon icon={Add01Icon} />,
      run: () => void navigate({ to: "/scenarios" }),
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
      { label: "Documents", items: collapsedDocuments },
      { label: "Assistant", items: collapsedAssistantChats },
      { label: "Actions", items: actions },
    ]);
  }
  if (query === "") {
    return withItems([
      { label: "Documents", items: collapsedDocuments },
      { label: "Campaigns", items: collapsedCampaigns },
      { label: "Assistant", items: collapsedAssistantChats },
      { label: "Actions", items: actions },
    ]);
  }
  return withItems([
    ...found,
    { label: "Actions", items: search(actions, query) },
    { label: "Settings", items: search(settings, query) },
  ]);
}
