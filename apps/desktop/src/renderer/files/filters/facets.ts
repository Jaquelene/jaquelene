import AiImageIcon from "@hugeicons-pro/core-stroke-rounded/AiImageIcon";
import AspectRatioIcon from "@hugeicons-pro/core-stroke-rounded/AspectRatioIcon";
import BubbleChatIcon from "@hugeicons-pro/core-stroke-rounded/BubbleChatIcon";
import Calendar03Icon from "@hugeicons-pro/core-stroke-rounded/Calendar03Icon";
import FileImageIcon from "@hugeicons-pro/core-stroke-rounded/FileImageIcon";
import FileTextIcon from "@hugeicons-pro/core-stroke-rounded/FileTextIcon";
import FolderOpenIcon from "@hugeicons-pro/core-stroke-rounded/FolderOpenIcon";
import Image01Icon from "@hugeicons-pro/core-stroke-rounded/Image01Icon";
import Link01Icon from "@hugeicons-pro/core-stroke-rounded/Link01Icon";
import RectangleHorizontalIcon from "@hugeicons-pro/core-stroke-rounded/RectangleHorizontalIcon";
import RectangleVerticalIcon from "@hugeicons-pro/core-stroke-rounded/RectangleVerticalIcon";
import Square01Icon from "@hugeicons-pro/core-stroke-rounded/Square01Icon";
import Unlink02Icon from "@hugeicons-pro/core-stroke-rounded/Unlink02Icon";
import type { IconSvgElement } from "@hugeicons/react";
import { type AssetPlace, type AssetSource, assetSources } from "#bridge/assets.ts";
import {
  type FacetKey,
  type Format,
  formats,
  nowhere,
  type Period,
  periodDays,
  places,
  type Shape,
  shapes,
} from "#bridge/file-query.ts";
import { campaignIcon } from "#renderer/campaigns/campaign-icon.ts";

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

const sourceChoices: Record<AssetSource, Omit<Choice, "value">> = {
  generated: { label: "Generated", icon: AiImageIcon },
  imported: { label: "Imported", icon: FolderOpenIcon },
};

const placeChoices: Record<AssetPlace, Omit<Choice, "value">> = {
  artwork: { label: "Scenario artwork", icon: Image01Icon },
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
  square: { label: "Square", icon: Square01Icon },
};

const periodLabels: Record<Period, string> = {
  "1d": "Today",
  "7d": "Last 7 days",
  "30d": "Last 30 days",
  "365d": "Last year",
};

const facets: Record<FacetKey, Facet> = {
  source: {
    label: "Source",
    noun: "sources",
    icon: AiImageIcon,
    multiple: false,
    choices: assetSources.map((value) => ({ value, ...sourceChoices[value] })),
  },
  usedIn: {
    label: "Used in",
    noun: "places",
    icon: Link01Icon,
    multiple: true,
    choices: [
      ...places.map((value) => ({ value, ...placeChoices[value] })),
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

export function labelSource(source: AssetSource) {
  return sourceChoices[source].label;
}

export function labelFormat(mime: string) {
  const format = formats.find((known) => known === mime);
  return format ? formatLabels[format] : mime;
}

export function facetOf(key: FacetKey) {
  return facets[key];
}
