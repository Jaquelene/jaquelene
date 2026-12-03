import BubbleChatIcon from "@hugeicons-pro/core-stroke-rounded/BubbleChatIcon";
import CompassIcon from "@hugeicons-pro/core-stroke-rounded/CompassIcon";
import FileTextIcon from "@hugeicons-pro/core-stroke-rounded/FileTextIcon";
import Image01Icon from "@hugeicons-pro/core-stroke-rounded/Image01Icon";
import Unlink02Icon from "@hugeicons-pro/core-stroke-rounded/Unlink02Icon";
import type { IconSvgElement } from "@hugeicons/react";
import type { Asset, AssetUsage } from "#bridge/assets.ts";

interface ImageFilter {
  show: "covers" | "documents" | "chats" | "unused" | undefined;
  label: string;
  emptyLabel: string;
  icon: IconSvgElement;
  matches: (usage: AssetUsage) => boolean;
}

export type ImageFilterId = ImageFilter["show"];

const noUsage: AssetUsage = { covers: [], documents: [], chats: [] };

const allImages: ImageFilter = {
  show: undefined,
  label: "All",
  emptyLabel: "No images yet",
  icon: Image01Icon,
  matches: () => true,
};

export const imageFilters: readonly ImageFilter[] = [
  allImages,
  {
    show: "covers",
    label: "Covers",
    emptyLabel: "No campaign covers",
    icon: CompassIcon,
    matches: ({ covers }) => covers.length > 0,
  },
  {
    show: "documents",
    label: "In documents",
    emptyLabel: "No images in documents",
    icon: FileTextIcon,
    matches: ({ documents }) => documents.length > 0,
  },
  {
    show: "chats",
    label: "In chats",
    emptyLabel: "No images in chats",
    icon: BubbleChatIcon,
    matches: ({ chats }) => chats.length > 0,
  },
  {
    show: "unused",
    label: "Unused",
    emptyLabel: "No unused images",
    icon: Unlink02Icon,
    matches: (usage) => Object.values(usage).every((places) => places.length === 0),
  },
];

export function findImageFilter(show: unknown) {
  return imageFilters.find((filter) => filter.show === show) ?? allImages;
}

export function usageOf(usage: Readonly<Record<string, AssetUsage>>, assetId: string) {
  return usage[assetId] ?? noUsage;
}

export function filterImages(
  images: readonly Asset[],
  usage: Readonly<Record<string, AssetUsage>>,
  { matches }: ImageFilter,
) {
  return images.filter(({ id }) => matches(usageOf(usage, id)));
}
