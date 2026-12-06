import FileTextIcon from "@hugeicons-pro/core-stroke-rounded/FileTextIcon";
import Folder01Icon from "@hugeicons-pro/core-stroke-rounded/Folder01Icon";
import Image01Icon from "@hugeicons-pro/core-stroke-rounded/Image01Icon";
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import { type Entry, type EntryKind, getEntryName } from "#bridge/entries.ts";
import { formatDate } from "#renderer/format-time.ts";
import { imageUrl } from "#renderer/images/images.ts";
import type { TileLook } from "#renderer/items/tile-grid.tsx";
import type { Box } from "#renderer/items/tile-layout.ts";

const pageAspect = 0.8;
const folderAspect = 1;
const minExcerptHeight = 80;

export const entryIcons: Readonly<Record<EntryKind, IconSvgElement>> = {
  folder: Folder01Icon,
  document: FileTextIcon,
  image: Image01Icon,
};

const kindLabels: Readonly<Record<EntryKind, string>> = {
  folder: "Folder",
  document: "Document",
  image: "Image",
};

function aspectOf(entry: Entry) {
  if (entry.kind === "folder") return folderAspect;
  if (entry.kind === "document") return pageAspect;
  const { width, height } = entry;
  return width > 0 && height > 0 ? Math.min(3, Math.max(0.5, width / height)) : 1;
}

function KindGlyph({ kind, box }: { kind: EntryKind; box: Box }) {
  return (
    <span className="grid size-full place-items-center text-muted">
      <HugeiconsIcon
        icon={entryIcons[kind]}
        style={{ width: box.height / 3, height: box.height / 3 }}
        strokeWidth={1.25}
      />
    </span>
  );
}

function preview(entry: Entry, box: Box) {
  if (entry.kind === "image") {
    return (
      <img
        src={imageUrl(entry.id, Math.max(box.width, box.height))}
        alt=""
        loading="lazy"
        decoding="async"
        className="size-full object-cover"
      />
    );
  }
  if (entry.kind === "document" && entry.excerpt !== "" && box.height >= minExcerptHeight) {
    return (
      <span className="block size-full overflow-hidden p-3 text-xs leading-relaxed whitespace-pre-line text-muted">
        {entry.excerpt}
      </span>
    );
  }
  return <KindGlyph kind={entry.kind} box={box} />;
}

export const entryLook: TileLook<Entry> = {
  label: getEntryName,
  icon: (entry) => <HugeiconsIcon icon={entryIcons[entry.kind]} className="size-3.5 shrink-0" />,
  aspect: aspectOf,
  preview,
  detail: (entry) => `${kindLabels[entry.kind]} · ${formatDate(entry.createdAt)}`,
};
