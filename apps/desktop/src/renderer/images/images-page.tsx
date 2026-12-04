import Delete02Icon from "@hugeicons-pro/core-stroke-rounded/Delete02Icon";
import PencilEdit02Icon from "@hugeicons-pro/core-stroke-rounded/PencilEdit02Icon";
import Search01Icon from "@hugeicons-pro/core-stroke-rounded/Search01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Button } from "@jaquelene/ui/button";
import { isCommandKey } from "@jaquelene/ui/keyboard";
import { Menu } from "@jaquelene/ui/menu";
import { useSearch } from "@tanstack/react-router";
import { type KeyboardEvent, useRef, useState } from "react";
import type { Asset } from "#bridge/assets.ts";
import { assets, assetUsage, getImageName, searchImages } from "#renderer/assets/assets.ts";
import { findTileButton, ImageGrid } from "#renderer/assets/image-grid.tsx";
import { imageViewer } from "#renderer/assets/image-viewer.tsx";
import { useImageDrop } from "#renderer/assets/use-image-drop.tsx";
import type { FinalFocus } from "#renderer/final-focus.ts";
import { deleteImagesPrompt } from "#renderer/images/delete-images-dialog.tsx";
import { ImageFilterControls } from "#renderer/images/image-filter-controls.tsx";
import { filterImages, type ImageFilterId } from "#renderer/images/image-filters.ts";
import { useImageReveal, useRevealImages } from "#renderer/images/image-reveal.ts";
import { renameImageDialog } from "#renderer/images/rename-image-dialog.tsx";
import { DeleteMenuItem } from "#renderer/items/delete-menu-item.tsx";
import { findItemId } from "#renderer/items/selectable-row.tsx";
import { useListFocus } from "#renderer/items/use-list-focus.ts";
import { useSelection } from "#renderer/items/use-selection.ts";
import { useStore, useStoreSelection } from "#renderer/store.ts";
import { formatCount } from "#renderer/usage/format-usage.ts";

function toListItems(images: readonly Asset[]) {
  return images.map((image) => ({ id: image.id, name: getImageName(image) }));
}

function ImageActions({
  images,
  finalFocus,
}: {
  images: readonly Asset[];
  finalFocus: FinalFocus;
}) {
  const [sole] = images;
  return (
    <>
      {sole && images.length === 1 && (
        <Menu.Item onClick={() => renameImageDialog.openWithPayload(sole)}>
          <HugeiconsIcon icon={PencilEdit02Icon} />
          Rename…
        </Menu.Item>
      )}
      <DeleteMenuItem
        deletePrompt={deleteImagesPrompt}
        items={toListItems(images)}
        finalFocus={finalFocus}
      />
    </>
  );
}

const noFilters: readonly ImageFilterId[] = [];

function emptyLabel(total: number, query: string, used: readonly ImageFilterId[]) {
  if (total === 0) return "No images yet";
  if (query) return "No images match that search";
  return used.length > 0 ? "No images match these filters" : "No images yet";
}

function countImages(count: number) {
  return `${formatCount(count)} ${count === 1 ? "image" : "images"}`;
}

interface FooterProps {
  total: number;
  selected: readonly Asset[];
  onDelete: () => void;
}

function ImagesFooter({ total, selected, onDelete }: FooterProps) {
  const hasSelection = selected.length > 0;
  return (
    <footer className="flex h-9 shrink-0 items-center justify-between gap-4 border-t border-line pr-1 pl-3.5 text-muted tabular-nums">
      {hasSelection
        ? `${formatCount(selected.length)} of ${countImages(total)} selected`
        : countImages(total)}
      {hasSelection && (
        <Button variant="ghost" onClick={onDelete}>
          <HugeiconsIcon icon={Delete02Icon} />
          Delete
        </Button>
      )}
    </footer>
  );
}

export function ImagesPage() {
  const used = useSearch({ from: "/images", select: (search) => search.used }) ?? noFilters;
  const images = useStore(assets) ?? [];
  const usage = useStore(assetUsage);
  const [query, setQuery] = useState("");
  const isLoading = used.length > 0 && !usage;
  const shown = isLoading ? [] : searchImages(filterImages(images, usage ?? {}, used), query);
  const selection = useSelection(shown, undefined);
  const selectedIds = useStoreSelection(selection, ({ ids }) => ids);
  const selected = shown.filter(({ id }) => selectedIds.has(id));
  const reveal = useImageReveal(() => setQuery(""));
  const searchInput = useRef<HTMLInputElement>(null);
  const { listRef, rowRef, createFinalFocus } = useListFocus(shown, searchInput, findTileButton);

  const revealImages = useRevealImages();
  const { dropProps, overlay } = useImageDrop(revealImages);

  function open(assetId: string) {
    const image = images.find(({ id }) => id === assetId);
    if (image) imageViewer.openWithPayload(image);
  }

  function finalFocusOn(assetId: string): FinalFocus {
    const fallback = createFinalFocus(assetId);
    return () => (listRef.current && findTileButton(listRef.current, assetId)) ?? fallback();
  }

  function promptDelete(images: readonly Asset[], focusId = images[0]?.id) {
    if (focusId !== undefined) deleteImagesPrompt.open(toListItems(images), finalFocusOn(focusId));
  }

  function handleKeyDown(event: KeyboardEvent) {
    const isOwn = event.target instanceof Node && event.currentTarget.contains(event.target);
    if (!isOwn || event.target instanceof HTMLInputElement) return;
    if (isCommandKey(event) && event.key.toLowerCase() === "a") {
      selection.selectAll();
    } else if (event.key === "Escape" && selected.length > 0) {
      selection.clear();
    } else if ((event.key === "Backspace" || event.key === "Delete") && selected.length > 0) {
      promptDelete(selected, findItemId(event.target));
    } else {
      return;
    }
    event.preventDefault();
  }

  return (
    <div className="relative flex h-full flex-col" onKeyDown={handleKeyDown} {...dropProps}>
      {images.length > 0 && (
        <div className="flex h-10 shrink-0 items-center gap-1.5 border-b border-line pr-1.5 pl-3.5">
          <label className="flex min-w-0 flex-1 items-center gap-3 self-stretch">
            <HugeiconsIcon icon={Search01Icon} className="size-4.5 shrink-0 text-muted" />
            <input
              ref={searchInput}
              type="search"
              aria-label="Search images"
              placeholder="Search images"
              className="min-w-0 flex-1 appearance-none bg-transparent outline-none placeholder:text-placeholder"
              value={query}
              onChange={(event) => setQuery(event.currentTarget.value)}
            />
          </label>
          <ImageFilterControls images={images} usage={usage} active={used} />
        </div>
      )}
      {shown.length > 0 ? (
        <ImageGrid
          images={shown}
          reveal={reveal}
          selectedIds={selectedIds}
          onSelect={(id, options) => selection.select(id, options)}
          onDeselect={selection.clear}
          onOpen={open}
          listRef={listRef}
          tileRef={rowRef}
          renderMenu={(image) => (
            <ImageActions
              images={selectedIds.has(image.id) ? selected : [image]}
              finalFocus={finalFocusOn(image.id)}
            />
          )}
        />
      ) : (
        !isLoading && (
          <p className="grid flex-1 place-content-center text-muted">
            {emptyLabel(images.length, query, used)}
          </p>
        )
      )}
      {shown.length > 0 && (
        <ImagesFooter
          total={shown.length}
          selected={selected}
          onDelete={() => promptDelete(selected)}
        />
      )}
      {overlay}
    </div>
  );
}
