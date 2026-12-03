import Add01Icon from "@hugeicons-pro/core-stroke-rounded/Add01Icon";
import CompassIcon from "@hugeicons-pro/core-stroke-rounded/CompassIcon";
import FilePlusIcon from "@hugeicons-pro/core-stroke-rounded/FilePlusIcon";
import FileTextIcon from "@hugeicons-pro/core-stroke-rounded/FileTextIcon";
import Navigation03Icon from "@hugeicons-pro/core-stroke-rounded/Navigation03Icon";
import PencilEdit02Icon from "@hugeicons-pro/core-stroke-rounded/PencilEdit02Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import type { CommandGroup } from "@jaquelene/ui/command-list";
import { useMatch, useNavigate } from "@tanstack/react-router";
import { getDocumentName } from "#bridge/documents.ts";
import { agentChats } from "#renderer/agent/agent-chats.ts";
import { changeAgentPanel } from "#renderer/agent/agent-panel-state.ts";
import { campaigns } from "#renderer/campaigns/campaigns.ts";
import type { CommandPaletteMode } from "#renderer/command-palette/command-palette-state.ts";
import { documents } from "#renderer/documents/documents.ts";
import { useOpenNewDocument } from "#renderer/documents/use-open-new-document.ts";
import { search } from "#renderer/search.ts";
import { settingsSections } from "#renderer/settings/settings-sections.ts";
import { useStore } from "#renderer/store.ts";

const recentLimit = 5;

function withItems(groups: CommandGroup[]) {
  return groups.filter(({ items }) => items.length > 0);
}

export function useCommandGroups(mode: CommandPaletteMode, query: string): CommandGroup[] {
  const navigate = useNavigate();
  const openNewDocument = useOpenNewDocument();
  const isAgentOpen = useMatch({ from: "/agent", shouldThrow: false, select: () => true });

  const documentCommands = (useStore(documents) ?? []).map((document) => ({
    id: document.id,
    label: getDocumentName(document),
    icon: <HugeiconsIcon icon={FileTextIcon} />,
    run: () =>
      void navigate({ to: "/library/documents/$documentId", params: { documentId: document.id } }),
  }));
  const campaignCommands = (useStore(campaigns) ?? []).map((campaign) => ({
    id: campaign.id,
    label: campaign.title,
    icon: <HugeiconsIcon icon={CompassIcon} />,
    run: () => void navigate({ to: "/campaigns/$campaignId", params: { campaignId: campaign.id } }),
  }));
  const agentChatCommands = (useStore(agentChats) ?? []).map((chat) => ({
    id: chat.id,
    label: chat.title,
    icon: <HugeiconsIcon icon={Navigation03Icon} />,
    run: () => void navigate({ to: "/agent/$chatId", params: { chatId: chat.id } }),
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
      icon: <HugeiconsIcon icon={FilePlusIcon} />,
      run: () => void openNewDocument(),
    },
    {
      id: "new-agent-chat",
      label: "New agent chat",
      icon: <HugeiconsIcon icon={PencilEdit02Icon} />,
      run: () =>
        isAgentOpen
          ? void navigate({ to: "/agent/new" })
          : changeAgentPanel({ isOpen: true, chatId: null }),
    },
  ];
  const settings = settingsSections.flatMap(({ pages }) =>
    pages.map(({ to, label, icon }) => ({
      id: to,
      label,
      icon: <HugeiconsIcon icon={icon} />,
      run: () => void navigate({ to }),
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
    { label: "Agent chats", items: search(agentChatCommands, query) },
    { label: "Actions", items: search(actions, query) },
    { label: "Settings", items: search(settings, query) },
  ]);
}
