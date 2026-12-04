import Delete02Icon from "@hugeicons-pro/core-stroke-rounded/Delete02Icon";
import PencilEdit02Icon from "@hugeicons-pro/core-stroke-rounded/PencilEdit02Icon";
import Search01Icon from "@hugeicons-pro/core-stroke-rounded/Search01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Button } from "@jaquelene/ui/button";
import { isCommandKey } from "@jaquelene/ui/keyboard";
import { Menu } from "@jaquelene/ui/menu";
import { type KeyboardEvent, useRef, useState } from "react";
import type { Asset } from "#bridge/assets.ts";
import { HeaderActions } from "#renderer/app-shell/header-actions.tsx";
import { assets, assetUsage, getImageName, searchImages } from "#renderer/assets/assets.ts";
import { findTileButton, ImageGrid } from "#renderer/assets/image-grid.tsx";
import { imageViewer } from "#renderer/assets/image-viewer.tsx";
import { useImageDrop } from "#renderer/assets/use-image-drop.tsx";
import type { FinalFocus } from "#renderer/final-focus.ts";
import { deleteImagesPrompt } from "#renderer/images/delete-images-dialog.tsx";
import { AddFilter } from "#renderer/images/filters/add-filter.tsx";
import { FilterBar } from "#renderer/images/filters/filter-bar.tsx";
import type { Filter } from "#renderer/images/filters/filter.ts";
import { filterImages } from "#renderer/images/filters/match.ts";
import { useImageReveal, useRevealImages } from "#renderer/images/image-reveal.ts";
import { NoImages, NoMatchingImages } from "#renderer/images/images-empty.tsx";
import { renameImageDialog } from "#renderer/images/rename-image-dialog.tsx";
import { SortMenu } from "#renderer/images/sort-menu.tsx";
import { imageSorting, sortImages } from "#renderer/images/sorting.ts";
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
  const images = useStore(assets) ?? [];
  const usage = useStore(assetUsage);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>([]);
  const isLoading = filter.length > 0 && !usage;
  const sorting = useStore(imageSorting);
  const shown = isLoading
    ? []
    : sortImages(searchImages(filterImages(images, usage ?? {}, filter), query), sorting);
  const selection = useSelection(shown, undefined);
  const selectedIds = useStoreSelection(selection, ({ ids }) => ids);
  const selected = shown.filter(({ id }) => selectedIds.has(id));
  const reveal = useImageReveal(showAll);
  const searchInput = useRef<HTMLInputElement>(null);
  const { listRef, rowRef, createFinalFocus } = useListFocus(shown, searchInput, findTileButton);

  const revealImages = useRevealImages();
  const { dropProps, overlay } = useImageDrop(revealImages, { pastesAnywhere: true });

  function showAll() {
    setQuery("");
    setFilter([]);
  }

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
        <HeaderActions>
          <div className="flex items-center gap-1">
            <label className="flex h-7 w-52 items-center gap-2 rounded-lg bg-fill px-2.5">
              <HugeiconsIcon icon={Search01Icon} className="size-4 shrink-0 text-muted" />
              <input
                ref={searchInput}
                type="search"
                aria-label="Search images"
                placeholder="Search"
                className="min-w-0 flex-1 appearance-none bg-transparent outline-none placeholder:text-placeholder"
                value={query}
                onChange={(event) => setQuery(event.currentTarget.value)}
              />
            </label>
            {filter.length === 0 && (
              <AddFilter filter={filter} onChange={setFilter} compact={false} />
            )}
            <SortMenu />
          </div>
        </HeaderActions>
      )}
      {images.length > 0 && filter.length > 0 && <FilterBar filter={filter} onChange={setFilter} />}
      {shown.length > 0 ? (
        <ImageGrid
          tileSize="large"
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
        !isLoading &&
        (images.length === 0 ? <NoImages /> : <NoMatchingImages onShowAll={showAll} />)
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
