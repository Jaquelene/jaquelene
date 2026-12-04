import BubbleChatIcon from "@hugeicons-pro/core-stroke-rounded/BubbleChatIcon";
import CompassIcon from "@hugeicons-pro/core-stroke-rounded/CompassIcon";
import FileTextIcon from "@hugeicons-pro/core-stroke-rounded/FileTextIcon";
import Unlink02Icon from "@hugeicons-pro/core-stroke-rounded/Unlink02Icon";
import type { IconSvgElement } from "@hugeicons/react";
import type { Asset, AssetUsage } from "#bridge/assets.ts";

export type ImageFilterId = "covers" | "documents" | "chats" | "unused";

interface ImageFilter {
  id: ImageFilterId;
  label: string;
  icon: IconSvgElement;
  matches: (usage: AssetUsage) => boolean;
}

const noUsage: AssetUsage = { covers: [], documents: [], chats: [] };

export const imageFilters: readonly ImageFilter[] = [
  {
    id: "covers",
    label: "Covers",
    icon: CompassIcon,
    matches: ({ covers }) => covers.length > 0,
  },
  {
    id: "documents",
    label: "In documents",
    icon: FileTextIcon,
    matches: ({ documents }) => documents.length > 0,
  },
  {
    id: "chats",
    label: "In chats",
    icon: BubbleChatIcon,
    matches: ({ chats }) => chats.length > 0,
  },
  {
    id: "unused",
    label: "Unused",
    icon: Unlink02Icon,
    matches: (usage) => Object.values(usage).every((places) => places.length === 0),
  },
];

export type UsageByAsset = Readonly<Record<string, AssetUsage>>;

export function findImageFilters(ids: readonly unknown[]) {
  return imageFilters.filter(({ id }) => ids.includes(id));
}

export function parseImageFilters(value: unknown) {
  return findImageFilters(Array.isArray(value) ? value : []).map(({ id }) => id);
}

export function usageOf(usage: UsageByAsset, assetId: string) {
  return usage[assetId] ?? noUsage;
}

export function filterImages(
  images: readonly Asset[],
  usage: UsageByAsset,
  ids: readonly ImageFilterId[],
) {
  if (ids.length === 0) return images;
  const active = findImageFilters(ids);
  return images.filter(({ id }) => active.some(({ matches }) => matches(usageOf(usage, id))));
}
