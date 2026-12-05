import PencilEdit02Icon from "@hugeicons-pro/core-stroke-rounded/PencilEdit02Icon";
import Search01Icon from "@hugeicons-pro/core-stroke-rounded/Search01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { isCommandKey } from "@jaquelene/ui/keyboard";
import { toasts } from "@jaquelene/ui/toast";
import { useNavigate } from "@tanstack/react-router";
import { type KeyboardEvent, useLayoutEffect, useRef, useState } from "react";
import { type Asset, getImageName, type NamedAsset } from "#bridge/assets.ts";
import type { Filter } from "#bridge/file-query.ts";
import { HeaderActions } from "#renderer/app-shell/header-actions.tsx";
import { findTileButton, ImageGrid } from "#renderer/assets/image-grid.tsx";
import { useImageDrop } from "#renderer/assets/use-image-drop.tsx";
import { callBackend } from "#renderer/backend/client.ts";
import { useEscape } from "#renderer/escape.ts";
import { deleteFilesPrompt } from "#renderer/files/delete-files-dialog.tsx";
import { useFileReveal, useRevealFiles } from "#renderer/files/file-reveal.ts";
import {
  countSelected,
  createFileSelection,
  isFileSelected,
} from "#renderer/files/file-selection.ts";
import { NoFiles, NoMatchingFiles } from "#renderer/files/files-empty.tsx";
import { fileLink } from "#renderer/files/files.ts";
import { AddFilter } from "#renderer/files/filters/add-filter.tsx";
import { FilterBar } from "#renderer/files/filters/filter-bar.tsx";
import { renameFileDialog } from "#renderer/files/rename-file-dialog.tsx";
import { SortMenu } from "#renderer/files/sort-menu.tsx";
import { fileSorting } from "#renderer/files/sorting.ts";
import { useFilePage } from "#renderer/files/use-file-page.ts";
import type { FinalFocus } from "#renderer/final-focus.ts";
import { deleteAction } from "#renderer/items/delete-menu-item.tsx";
import {
  ActionMenuItems,
  findShortcutAction,
  type ItemAction,
} from "#renderer/items/item-action.tsx";
import { findItemId } from "#renderer/items/selectable-row.tsx";
import { SelectionBar } from "#renderer/items/selection-bar.tsx";
import { useListFocus } from "#renderer/items/use-list-focus.ts";
import { useStore } from "#renderer/store.ts";
import { formatCount } from "#renderer/usage/format-usage.ts";

const noFiles: readonly Asset[] = [];

function toListItems(files: readonly NamedAsset[]) {
  return files.map((file) => ({ id: file.id, name: getImageName(file) }));
}

const renameAction: ItemAction<"rename"> = {
  id: "rename",
  label: "Rename",
  menuLabel: "Rename…",
  icon: PencilEdit02Icon,
  shortcut: { key: "F2" },
};

function fileActions(count: number, sole: Asset | undefined) {
  const remove = deleteAction(deleteFilesPrompt, count);
  return sole ? [renameAction, remove] : [remove];
}

type FileActionId = ReturnType<typeof fileActions>[number]["id"];

function runFileAction(id: FileActionId, sole: Asset | undefined, onDelete: () => void) {
  if (id === "delete") onDelete();
  else if (sole) renameFileDialog.openWithPayload(sole);
}

function countFiles(count: number) {
  return `${formatCount(count)} ${count === 1 ? "file" : "files"}`;
}

function FilesFooter({ total, selectedCount }: { total: number; selectedCount: number }) {
  return (
    <footer className="flex h-9 shrink-0 items-center border-t border-line px-3.5 text-muted tabular-nums">
      {selectedCount > 0
        ? `${formatCount(selectedCount)} of ${countFiles(total)} selected`
        : countFiles(total)}
    </footer>
  );
}

export function FilesPage() {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>([]);
  const sorting = useStore(fileSorting);
  const reveal = useFileReveal(showAll);
  const {
    page,
    query: fileQuery,
    loadMore,
  } = useFilePage({ filter, sorting, search: query, reveal: reveal?.assetId });
  const shown = page?.files ?? noFiles;
  const total = page?.total ?? 0;
  const hasNoFiles = total === 0 && page !== undefined && !query && filter.length === 0;
  const [selection] = useState(createFileSelection);
  const selectionState = useStore(selection);
  const selected = shown.filter(({ id }) => isFileSelected(selectionState, id));
  const selectedIds = new Set(selected.map(({ id }) => id));
  const selectedCount = countSelected(selectionState, total);
  const sole = selectedCount === 1 ? selected[0] : undefined;
  useEscape(selectedCount > 0, () => selection.clear());
  const searchInput = useRef<HTMLInputElement>(null);
  const { listRef, rowRef, createFinalFocus } = useListFocus(shown, searchInput, findTileButton);

  const revealFiles = useRevealFiles();
  const { dropProps, overlay } = useImageDrop(revealFiles, { pastesAnywhere: true });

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

  function open(fileId: string) {
    void navigate(fileLink(fileId));
  }

  function finalFocusOn(assetId: string): FinalFocus {
    const fallback = createFinalFocus(assetId);
    return () => (listRef.current && findTileButton(listRef.current, assetId)) ?? fallback();
  }

  function promptDelete(files: readonly NamedAsset[], focusId = files[0]?.id) {
    if (files.length === 0) return;
    deleteFilesPrompt.open(
      toListItems(files),
      focusId === undefined ? undefined : finalFocusOn(focusId),
    );
  }

  function promptDeleteSelected(focusId = selected[0]?.id) {
    const { all, ids } = selection.get();
    if (!all) return promptDelete(selected, focusId);
    callBackend((backend) => backend.ResolveFiles({ query: fileQuery, except: [...ids] }))
      .then((files) => promptDelete(files, focusId))
      .catch(() => toasts.add({ title: "Couldn’t find the selected files. Try again." }));
  }

  function runOnSelection(id: FileActionId, focusId?: string) {
    runFileAction(id, sole, () => promptDeleteSelected(focusId));
  }

  function handleKeyDown(event: KeyboardEvent) {
    const isOwn = event.target instanceof Node && event.currentTarget.contains(event.target);
    if (!isOwn || event.target instanceof HTMLInputElement) return;
    if (isCommandKey(event) && event.key.toLowerCase() === "a" && total > 0) {
      selection.selectAll();
    } else {
      const action =
        selectedCount > 0 &&
        findShortcutAction(event.nativeEvent, fileActions(selectedCount, sole));
      if (!action) return;
      runOnSelection(action.id, findItemId(event.target));
    }
    event.preventDefault();
  }

  return (
    <div className="relative flex h-full flex-col" onKeyDown={handleKeyDown} {...dropProps}>
      {page && !hasNoFiles && (
        <HeaderActions>
          <div className="flex items-center gap-1">
            <label className="flex h-7 w-52 items-center gap-2 rounded-lg bg-fill px-2.5">
              <HugeiconsIcon icon={Search01Icon} className="size-4 shrink-0 text-muted" />
              <input
                ref={searchInput}
                type="search"
                aria-label="Search files"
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
      {!hasNoFiles && filter.length > 0 && <FilterBar filter={filter} onChange={setFilter} />}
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
            renderMenu={(file) =>
              selectedIds.has(file.id) ? (
                <ActionMenuItems
                  actions={fileActions(selectedCount, sole)}
                  onAction={(id) => runOnSelection(id, file.id)}
                />
              ) : (
                <ActionMenuItems
                  actions={fileActions(1, file)}
                  onAction={(id) => runFileAction(id, file, () => promptDelete([file]))}
                />
              )
            }
          />
          {selectedCount > 0 && (
            <SelectionBar
              count={selectedCount}
              actions={fileActions(selectedCount, sole)}
              onAction={(id) => runOnSelection(id)}
              onClear={() => selection.clear()}
            />
          )}
        </div>
      ) : (
        page && (hasNoFiles ? <NoFiles /> : <NoMatchingFiles onShowAll={showAll} />)
      )}
      {shown.length > 0 && <FilesFooter total={total} selectedCount={selectedCount} />}
      {overlay}
    </div>
  );
}
