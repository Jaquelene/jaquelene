import AiMagicIcon from "@hugeicons-pro/core-stroke-rounded/AiMagicIcon";
import AspectRatioIcon from "@hugeicons-pro/core-stroke-rounded/AspectRatioIcon";
import BubbleChatIcon from "@hugeicons-pro/core-stroke-rounded/BubbleChatIcon";
import Calendar03Icon from "@hugeicons-pro/core-stroke-rounded/Calendar03Icon";
import FileImageIcon from "@hugeicons-pro/core-stroke-rounded/FileImageIcon";
import Files01Icon from "@hugeicons-pro/core-stroke-rounded/Files01Icon";
import FileTextIcon from "@hugeicons-pro/core-stroke-rounded/FileTextIcon";
import Link01Icon from "@hugeicons-pro/core-stroke-rounded/Link01Icon";
import RectangleHorizontalIcon from "@hugeicons-pro/core-stroke-rounded/RectangleHorizontalIcon";
import RectangleVerticalIcon from "@hugeicons-pro/core-stroke-rounded/RectangleVerticalIcon";
import Route01Icon from "@hugeicons-pro/core-stroke-rounded/Route01Icon";
import SquareIcon from "@hugeicons-pro/core-stroke-rounded/SquareIcon";
import Unlink02Icon from "@hugeicons-pro/core-stroke-rounded/Unlink02Icon";
import UserIcon from "@hugeicons-pro/core-stroke-rounded/UserIcon";
import type { IconSvgElement } from "@hugeicons/react";
import { type FileKind, fileKinds, type FileSource, fileSources } from "#bridge/file-kinds.ts";
import {
  type FacetKey,
  type Format,
  formats,
  nowhere,
  type Period,
  periodDays,
  type Shape,
  shapes,
} from "#bridge/file-query.ts";
import { type FilePlace, filePlaces } from "#bridge/files.ts";
import { campaignIcon } from "#renderer/campaigns/campaign-icon.ts";
import { entryIcons } from "#renderer/files/entry-look.tsx";
import { scenarioIcon } from "#renderer/scenarios/scenario-icon.ts";

export interface Choice {
  value: string;
  label: string;
  icon?: IconSvgElement;
}

export interface Facet {
  label: string;
  noun: string;
  icon: IconSvgElement;
  multiple: boolean;
  choices: readonly Choice[];
  lookup?: "campaigns";
}

const sourceChoices: Record<FileSource, Omit<Choice, "value">> = {
  generated: { label: "Generated", icon: AiMagicIcon },
  added: { label: "Added by you", icon: UserIcon },
};

const kindChoices: Record<FileKind, Omit<Choice, "value">> = {
  document: { label: "Documents", icon: entryIcons.document },
  image: { label: "Images", icon: entryIcons.image },
};

const placeChoices: Record<FilePlace, Omit<Choice, "value">> = {
  scenarios: { label: "Scenarios", icon: scenarioIcon },
  campaigns: { label: "Campaign narrators", icon: campaignIcon },
  documents: { label: "Documents", icon: FileTextIcon },
  chats: { label: "Chats", icon: BubbleChatIcon },
};

const formatLabels: Record<Format, string> = {
  "image/png": "PNG",
  "image/jpeg": "JPEG",
  "image/webp": "WebP",
  "image/gif": "GIF",
};

const shapeChoices: Record<Shape, Omit<Choice, "value">> = {
  landscape: { label: "Landscape", icon: RectangleHorizontalIcon },
  portrait: { label: "Portrait", icon: RectangleVerticalIcon },
  square: { label: "Square", icon: SquareIcon },
};

const periodLabels: Record<Period, string> = {
  "1d": "Today",
  "7d": "Last 7 days",
  "30d": "Last 30 days",
  "365d": "Last year",
};

const facets: Record<FacetKey, Facet> = {
  kind: {
    label: "Kind",
    noun: "kinds",
    icon: Files01Icon,
    multiple: true,
    choices: fileKinds.map((value) => ({ value, ...kindChoices[value] })),
  },
  source: {
    label: "Source",
    noun: "sources",
    icon: Route01Icon,
    multiple: false,
    choices: fileSources.map((value) => ({ value, ...sourceChoices[value] })),
  },
  usedIn: {
    label: "Used in",
    noun: "places",
    icon: Link01Icon,
    multiple: true,
    choices: [
      ...filePlaces.map((value) => ({ value, ...placeChoices[value] })),
      { value: nowhere, label: "Nowhere", icon: Unlink02Icon },
    ],
  },
  campaign: {
    label: "Campaign",
    noun: "campaigns",
    icon: campaignIcon,
    multiple: true,
    choices: [],
    lookup: "campaigns",
  },
  format: {
    label: "Format",
    noun: "formats",
    icon: FileImageIcon,
    multiple: true,
    choices: formats.map((value) => ({ value, label: formatLabels[value] })),
  },
  shape: {
    label: "Shape",
    noun: "shapes",
    icon: AspectRatioIcon,
    multiple: true,
    choices: shapes.map((value) => ({ value, ...shapeChoices[value] })),
  },
  added: {
    label: "Added",
    noun: "dates",
    icon: Calendar03Icon,
    multiple: false,
    choices: (Object.keys(periodDays) as Period[]).map((value) => ({
      value,
      label: periodLabels[value],
    })),
  },
};

export function labelSource(source: FileSource) {
  return sourceChoices[source].label;
}

export function labelFormat(mime: string) {
  const format = formats.find((known) => known === mime);
  return format ? formatLabels[format] : mime;
}

export function facetOf(key: FacetKey) {
  return facets[key];
}
