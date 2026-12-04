import Delete02Icon from "@hugeicons-pro/core-stroke-rounded/Delete02Icon";
import PencilEdit02Icon from "@hugeicons-pro/core-stroke-rounded/PencilEdit02Icon";
import Search01Icon from "@hugeicons-pro/core-stroke-rounded/Search01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { isCommandKey } from "@jaquelene/ui/keyboard";
import { Menu } from "@jaquelene/ui/menu";
import { toasts } from "@jaquelene/ui/toast";
import { TooltipButton } from "@jaquelene/ui/tooltip-button";
import { type KeyboardEvent, useLayoutEffect, useRef, useState } from "react";
import { type Asset, getImageName, type NamedAsset } from "#bridge/assets.ts";
import type { Filter } from "#bridge/image-query.ts";
import { HeaderActions } from "#renderer/app-shell/header-actions.tsx";
import { findTileButton, ImageGrid } from "#renderer/assets/image-grid.tsx";
import { imageViewer } from "#renderer/assets/image-viewer.tsx";
import { useImageDrop } from "#renderer/assets/use-image-drop.tsx";
import { callBackend } from "#renderer/backend/client.ts";
import { useEscape } from "#renderer/escape.ts";
import type { FinalFocus } from "#renderer/final-focus.ts";
import { deleteImagesPrompt } from "#renderer/images/delete-images-dialog.tsx";
import { AddFilter } from "#renderer/images/filters/add-filter.tsx";
import { FilterBar } from "#renderer/images/filters/filter-bar.tsx";
import { useImageReveal, useRevealImages } from "#renderer/images/image-reveal.ts";
import {
  countSelected,
  createImageSelection,
  isImageSelected,
} from "#renderer/images/image-selection.ts";
import { NoImages, NoMatchingImages } from "#renderer/images/images-empty.tsx";
import { renameImageDialog } from "#renderer/images/rename-image-dialog.tsx";
import { SortMenu } from "#renderer/images/sort-menu.tsx";
import { imageSorting } from "#renderer/images/sorting.ts";
import { useImagePage } from "#renderer/images/use-image-page.ts";
import { DeleteMenuAction } from "#renderer/items/delete-menu-item.tsx";
import { findItemId } from "#renderer/items/selectable-row.tsx";
import { SelectionBar } from "#renderer/items/selection-bar.tsx";
import { useListFocus } from "#renderer/items/use-list-focus.ts";
import { useStore } from "#renderer/store.ts";
import { formatCount } from "#renderer/usage/format-usage.ts";

const noImages: readonly Asset[] = [];
const deleteShortcut = { key: "Backspace" };

function toListItems(images: readonly NamedAsset[]) {
  return images.map((image) => ({ id: image.id, name: getImageName(image) }));
}

interface ActionsProps {
  count: number;
  sole: Asset | undefined;
  onDelete: () => void;
}

function ImageActions({ count, sole, onDelete }: ActionsProps) {
  return (
    <>
      {sole && (
        <Menu.Item onClick={() => renameImageDialog.openWithPayload(sole)}>
          <HugeiconsIcon icon={PencilEdit02Icon} />
          Rename…
        </Menu.Item>
      )}
      <DeleteMenuAction deletePrompt={deleteImagesPrompt} count={count} onClick={onDelete} />
    </>
  );
}

function countImages(count: number) {
  return `${formatCount(count)} ${count === 1 ? "image" : "images"}`;
}

function ImagesFooter({ total, selectedCount }: { total: number; selectedCount: number }) {
  return (
    <footer className="flex h-9 shrink-0 items-center border-t border-line px-3.5 text-muted tabular-nums">
      {selectedCount > 0
        ? `${formatCount(selectedCount)} of ${countImages(total)} selected`
        : countImages(total)}
    </footer>
  );
}

export function ImagesPage() {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>([]);
  const sorting = useStore(imageSorting);
  const reveal = useImageReveal(showAll);
  const {
    page,
    query: imageQuery,
    loadMore,
  } = useImagePage({ filter, sorting, search: query, reveal: reveal?.assetId });
  const shown = page?.images ?? noImages;
  const total = page?.total ?? 0;
  const isLibraryEmpty = total === 0 && page !== undefined && !query && filter.length === 0;
  const [selection] = useState(createImageSelection);
  const selectionState = useStore(selection);
  const selected = shown.filter(({ id }) => isImageSelected(selectionState, id));
  const selectedIds = new Set(selected.map(({ id }) => id));
  const selectedCount = countSelected(selectionState, total);
  const sole = selectedCount === 1 ? selected[0] : undefined;
  useEscape(selectedCount > 0, () => selection.clear());
  const searchInput = useRef<HTMLInputElement>(null);
  const { listRef, rowRef, createFinalFocus } = useListFocus(shown, searchInput, findTileButton);

  const revealImages = useRevealImages();
  const { dropProps, overlay } = useImageDrop(revealImages, { pastesAnywhere: true });

  useLayoutEffect(() => {
    selection.setLoaded(
      shown.map(({ id }) => id),
      total,
    );
  }, [selection, shown, total]);

  function showAll() {
    setQuery("");
    setFilter([]);
  }

  function open(assetId: string) {
    const image = shown.find(({ id }) => id === assetId);
    if (image) imageViewer.openWithPayload(image);
  }

  function finalFocusOn(assetId: string): FinalFocus {
    const fallback = createFinalFocus(assetId);
    return () => (listRef.current && findTileButton(listRef.current, assetId)) ?? fallback();
  }

  function promptDelete(images: readonly NamedAsset[], focusId = images[0]?.id) {
    if (images.length === 0) return;
    deleteImagesPrompt.open(
      toListItems(images),
      focusId === undefined ? undefined : finalFocusOn(focusId),
    );
  }

  function promptDeleteSelected(focusId = selected[0]?.id) {
    const { all, ids } = selection.get();
    if (!all) return promptDelete(selected, focusId);
    callBackend((backend) => backend.ResolveImages({ query: imageQuery, except: [...ids] }))
      .then((images) => promptDelete(images, focusId))
      .catch(() => toasts.add({ title: "Couldn’t find the selected images. Try again." }));
  }

  function handleKeyDown(event: KeyboardEvent) {
    const isOwn = event.target instanceof Node && event.currentTarget.contains(event.target);
    if (!isOwn || event.target instanceof HTMLInputElement) return;
    if (isCommandKey(event) && event.key.toLowerCase() === "a" && total > 0) {
      selection.selectAll();
    } else if ((event.key === "Backspace" || event.key === "Delete") && selectedCount > 0) {
      promptDeleteSelected(findItemId(event.target));
    } else {
      return;
    }
    event.preventDefault();
  }

  return (
    <div className="relative flex h-full flex-col" onKeyDown={handleKeyDown} {...dropProps}>
      {page && !isLibraryEmpty && (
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
      {!isLibraryEmpty && filter.length > 0 && <FilterBar filter={filter} onChange={setFilter} />}
      {shown.length > 0 ? (
        <div className="relative flex min-h-0 flex-1 flex-col">
          <ImageGrid
            tileSize="large"
            images={shown}
            reveal={reveal}
            selectedIds={selectedIds}
            onSelect={(id, options) => selection.select(id, options)}
            onDeselect={() => selection.clear()}
            onOpen={open}
            listRef={listRef}
            tileRef={rowRef}
            onEndReached={loadMore}
            renderMenu={(image) => {
              const isSelected = selectedIds.has(image.id);
              const count = isSelected ? selectedCount : 1;
              return (
                <ImageActions
                  count={count}
                  sole={count === 1 ? image : undefined}
                  onDelete={() =>
                    isSelected ? promptDeleteSelected(image.id) : promptDelete([image])
                  }
                />
              );
            }}
          />
          {selectedCount > 0 && (
            <SelectionBar count={selectedCount} onClear={() => selection.clear()}>
              {sole && (
                <TooltipButton
                  label="Rename"
                  onClick={() => renameImageDialog.openWithPayload(sole)}
                >
                  <HugeiconsIcon icon={PencilEdit02Icon} />
                </TooltipButton>
              )}
              <TooltipButton
                label="Delete"
                shortcut={deleteShortcut}
                onClick={() => promptDeleteSelected()}
              >
                <HugeiconsIcon icon={Delete02Icon} />
              </TooltipButton>
            </SelectionBar>
          )}
        </div>
      ) : (
        page && (isLibraryEmpty ? <NoImages /> : <NoMatchingImages onShowAll={showAll} />)
      )}
      {shown.length > 0 && <ImagesFooter total={total} selectedCount={selectedCount} />}
      {overlay}
    </div>
  );
}
