import AspectRatioIcon from "@hugeicons-pro/core-stroke-rounded/AspectRatioIcon";
import BubbleChatIcon from "@hugeicons-pro/core-stroke-rounded/BubbleChatIcon";
import Calendar03Icon from "@hugeicons-pro/core-stroke-rounded/Calendar03Icon";
import CompassIcon from "@hugeicons-pro/core-stroke-rounded/CompassIcon";
import FileImageIcon from "@hugeicons-pro/core-stroke-rounded/FileImageIcon";
import FileTextIcon from "@hugeicons-pro/core-stroke-rounded/FileTextIcon";
import Image01Icon from "@hugeicons-pro/core-stroke-rounded/Image01Icon";
import Link01Icon from "@hugeicons-pro/core-stroke-rounded/Link01Icon";
import RectangleHorizontalIcon from "@hugeicons-pro/core-stroke-rounded/RectangleHorizontalIcon";
import RectangleVerticalIcon from "@hugeicons-pro/core-stroke-rounded/RectangleVerticalIcon";
import Square01Icon from "@hugeicons-pro/core-stroke-rounded/Square01Icon";
import Unlink02Icon from "@hugeicons-pro/core-stroke-rounded/Unlink02Icon";
import type { IconSvgElement } from "@hugeicons/react";
import type { Asset, AssetPlace, AssetUsage } from "#bridge/assets.ts";

export interface ImageFacts {
  image: Asset;
  usage: AssetUsage;
  today: number;
}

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
  matches: (value: string, facts: ImageFacts) => boolean;
}

const dayMs = 24 * 60 * 60 * 1000;
const squareTolerance = 0.05;

const places: readonly (Choice & { value: AssetPlace })[] = [
  { value: "covers", label: "Campaign covers", icon: Image01Icon },
  { value: "documents", label: "Documents", icon: FileTextIcon },
  { value: "chats", label: "Chats", icon: BubbleChatIcon },
];
const nowhere = "nowhere";

function isPlace(value: string): value is AssetPlace {
  return places.some((place) => place.value === value);
}

const formats = [
  { value: "image/png", label: "PNG" },
  { value: "image/jpeg", label: "JPEG" },
  { value: "image/webp", label: "WebP" },
  { value: "image/gif", label: "GIF" },
];

const shapes = [
  { value: "landscape", label: "Landscape", icon: RectangleHorizontalIcon },
  { value: "portrait", label: "Portrait", icon: RectangleVerticalIcon },
  { value: "square", label: "Square", icon: Square01Icon },
];

function shapeOf({ width, height }: Asset) {
  if (width <= 0 || height <= 0) return undefined;
  const ratio = width / height;
  if (Math.abs(ratio - 1) <= squareTolerance) return "square";
  return ratio > 1 ? "landscape" : "portrait";
}

const periods = [
  { value: "1d", label: "Today", days: 1 },
  { value: "7d", label: "Last 7 days", days: 7 },
  { value: "30d", label: "Last 30 days", days: 30 },
  { value: "365d", label: "Last year", days: 365 },
];

const facets = {
  usedIn: {
    label: "Used in",
    noun: "places",
    icon: Link01Icon,
    multiple: true,
    choices: [...places, { value: nowhere, label: "Nowhere", icon: Unlink02Icon }],
    matches: (value, { usage }) =>
      isPlace(value)
        ? usage[value].length > 0
        : value === nowhere && places.every((place) => usage[place.value].length === 0),
  },
  campaign: {
    label: "Campaign",
    noun: "campaigns",
    icon: CompassIcon,
    multiple: true,
    choices: [],
    lookup: "campaigns",
    matches: (value, { usage }) => usage.campaignIds.includes(value),
  },
  format: {
    label: "Format",
    noun: "formats",
    icon: FileImageIcon,
    multiple: true,
    choices: formats,
    matches: (value, { image }) => image.mime === value,
  },
  shape: {
    label: "Shape",
    noun: "shapes",
    icon: AspectRatioIcon,
    multiple: true,
    choices: shapes,
    matches: (value, { image }) => shapeOf(image) === value,
  },
  added: {
    label: "Added",
    noun: "dates",
    icon: Calendar03Icon,
    multiple: false,
    choices: periods,
    matches: (value, { image, today }) => {
      const period = periods.find((choice) => choice.value === value);
      return period !== undefined && image.createdAt >= today - (period.days - 1) * dayMs;
    },
  },
} satisfies Record<string, Facet>;

export type FacetKey = keyof typeof facets;

export const facetKeys = Object.keys(facets) as FacetKey[];

export function facetOf(key: FacetKey): Facet {
  return facets[key];
}
