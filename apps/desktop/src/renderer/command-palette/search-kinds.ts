import FileTextIcon from "@hugeicons-pro/core-stroke-rounded/FileTextIcon";
import Navigation03Icon from "@hugeicons-pro/core-stroke-rounded/Navigation03Icon";
import type { IconSvgElement } from "@hugeicons/react";
import type { useNavigate } from "@tanstack/react-router";
import { getDocumentName } from "#bridge/documents.ts";
import type { SearchKind } from "#bridge/search-index.ts";
import { assistantChatLink } from "#renderer/assistant/assistant-chats.ts";
import { campaignIcon } from "#renderer/campaigns/campaign-icon.ts";
import { campaignLink } from "#renderer/campaigns/campaigns.ts";
import { documentLink } from "#renderer/documents/documents.ts";

type Navigate = ReturnType<typeof useNavigate>;

interface SearchKindView {
  readonly group: string;
  readonly icon: IconSvgElement;
  readonly label: (title: string) => string;
  readonly open: (navigate: Navigate, id: string) => void;
}

export const searchKinds: Record<SearchKind, SearchKindView> = {
  document: {
    group: "Documents",
    icon: FileTextIcon,
    label: (name) => getDocumentName({ name }),
    open: (navigate, id) => void navigate(documentLink(id)),
  },
  campaign: {
    group: "Campaigns",
    icon: campaignIcon,
    label: (title) => title,
    open: (navigate, id) => void navigate(campaignLink(id)),
  },
  assistant: {
    group: "Assistant",
    icon: Navigation03Icon,
    label: (title) => title,
    open: (navigate, id) => void navigate(assistantChatLink(id)),
  },
};
