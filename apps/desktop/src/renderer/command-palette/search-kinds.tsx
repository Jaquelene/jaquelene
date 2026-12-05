import FileTextIcon from "@hugeicons-pro/core-stroke-rounded/FileTextIcon";
import Navigation03Icon from "@hugeicons-pro/core-stroke-rounded/Navigation03Icon";
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import type { Command } from "@jaquelene/ui/command-list";
import { useNavigate } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { getImageName } from "#bridge/assets.ts";
import { getDocumentName } from "#bridge/documents.ts";
import { getScenarioTitle } from "#bridge/scenarios.ts";
import type { SearchKind } from "#bridge/search-index.ts";
import { Thumbnail } from "#renderer/assets/thumbnail.tsx";
import { assistantChatLink } from "#renderer/assistant/assistant-chats.ts";
import { campaignIcon } from "#renderer/campaigns/campaign-icon.ts";
import { campaignLink } from "#renderer/campaigns/campaigns.ts";
import { documentLink } from "#renderer/documents/documents.ts";
import { fileLink } from "#renderer/files/files.ts";
import { scenarioIcon } from "#renderer/scenarios/scenario-icon.ts";
import { scenarioLink } from "#renderer/scenarios/scenarios.ts";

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

export const searchKinds: Record<SearchKind, SearchKindView> = {
  document: {
    group: "Documents",
    icon: glyph(FileTextIcon),
    label: (name) => getDocumentName({ name }),
    open: (navigate, id) => void navigate(documentLink(id)),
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
    icon: glyph(Navigation03Icon),
    label: (title) => title,
    open: (navigate, id) => void navigate(assistantChatLink(id)),
  },
  file: {
    group: "Files",
    icon: (id) => <Thumbnail assetId={id} />,
    label: (name) => getImageName({ name }),
    open: (navigate, id) => void navigate(fileLink(id)),
  },
};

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
