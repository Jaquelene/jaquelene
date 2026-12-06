import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import type { Command } from "@jaquelene/ui/command-list";
import { useNavigate } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { getDocumentName } from "#bridge/documents.ts";
import { getFolderName } from "#bridge/folders.ts";
import { getImageName } from "#bridge/images.ts";
import { getScenarioTitle } from "#bridge/scenarios.ts";
import type { SearchKind } from "#bridge/search-index.ts";
import { assistantChatLink } from "#renderer/assistant/assistant-chats.ts";
import { assistantIcon } from "#renderer/assistant/assistant-icon.ts";
import { campaignIcon } from "#renderer/campaigns/campaign-icon.ts";
import { campaignLink } from "#renderer/campaigns/campaigns.ts";
import { entryIcons } from "#renderer/files/entry-look.tsx";
import { folderLink } from "#renderer/files/folders.ts";
import { Thumbnail } from "#renderer/images/thumbnail.tsx";
import { scenarioIcon } from "#renderer/scenarios/scenario-icon.ts";
import { scenarioLink } from "#renderer/scenarios/scenarios.ts";
import { fileLink } from "#renderer/viewer/viewer-history.ts";

type Navigate = ReturnType<typeof useNavigate>;

function glyph(icon: IconSvgElement) {
  return () => <HugeiconsIcon icon={icon} />;
}

interface SearchKindView {
  readonly group: string;
  readonly icon: (id: string) => ReactNode;
  readonly label: (title: string) => string;
  readonly open: (navigate: Navigate, id: string) => void;
}

export const filesGroup = "Files";

export const searchKinds: Record<SearchKind, SearchKindView> = {
  folder: {
    group: filesGroup,
    icon: glyph(entryIcons.folder),
    label: (name) => getFolderName({ name }),
    open: (navigate, id) => void navigate(folderLink(id)),
  },
  document: {
    group: filesGroup,
    icon: glyph(entryIcons.document),
    label: (name) => getDocumentName({ name }),
    open: (navigate, id) => void navigate(fileLink(id)),
  },
  scenario: {
    group: "Scenarios",
    icon: glyph(scenarioIcon),
    label: (title) => getScenarioTitle({ title }),
    open: (navigate, id) => void navigate(scenarioLink(id)),
  },
  campaign: {
    group: "Campaigns",
    icon: glyph(campaignIcon),
    label: (title) => title,
    open: (navigate, id) => void navigate(campaignLink(id)),
  },
  assistant: {
    group: "Assistant",
    icon: glyph(assistantIcon),
    label: (title) => title,
    open: (navigate, id) => void navigate(assistantChatLink(id)),
  },
  image: {
    group: filesGroup,
    icon: (id) => <Thumbnail imageId={id} />,
    label: (name) => getImageName({ name }),
    open: (navigate, id) => void navigate(fileLink(id)),
  },
};

export const searchGroups = [...new Set(Object.values(searchKinds).map(({ group }) => group))];

interface Target {
  readonly id: string;
  readonly title: string;
  readonly detail?: string | null | undefined;
}

export function useTargetCommand() {
  const navigate = useNavigate();
  return (kind: SearchKind, { id, title, detail }: Target): Command => {
    const view = searchKinds[kind];
    return {
      id,
      label: view.label(title),
      ...(detail && { detail }),
      icon: view.icon(id),
      run: () => view.open(navigate, id),
    };
  };
}
