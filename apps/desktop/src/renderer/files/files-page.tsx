import { isCommandKey } from "@jaquelene/ui/keyboard";
import { toasts } from "@jaquelene/ui/toast";
import { useNavigate } from "@tanstack/react-router";
import { type KeyboardEvent, useEffect, useLayoutEffect, useMemo, useState } from "react";
import type { Entry, EntrySummary } from "#bridge/entries.ts";
import { getFolderName } from "#bridge/folders.ts";
import { HeaderActions } from "#renderer/app-shell/header-actions.tsx";
import { callBackend } from "#renderer/backend/client.ts";
import { useEscape } from "#renderer/escape.ts";
import { entryLink } from "#renderer/files/entries.ts";
import { entryCommands } from "#renderer/files/entry-commands.ts";
import { entryLook } from "#renderer/files/entry-look.tsx";
import {
  countSelected,
  createFileSelection,
  isFileSelected,
} from "#renderer/files/file-selection.ts";
import { NoFiles, NoMatchingFiles } from "#renderer/files/files-empty.tsx";
import {
  fileReveal,
  filesFilter,
  filesLayout,
  showAllFiles,
  useRevealFiles,
} from "#renderer/files/files-view.ts";
import { AddFilter } from "#renderer/files/filters/add-filter.tsx";
import { FilterBar } from "#renderer/files/filters/filter-bar.tsx";
import { useFolderTrail } from "#renderer/files/folders.ts";
import { LayoutToggle } from "#renderer/files/layout-toggle.tsx";
import { SortMenu } from "#renderer/files/sort-menu.tsx";
import { fileSorting } from "#renderer/files/sorting.ts";
import { useFilePage } from "#renderer/files/use-file-page.ts";
import type { FinalFocus } from "#renderer/final-focus.ts";
import { useImageDrop } from "#renderer/images/use-image-drop.tsx";
import { CommandMenuItems, findCommand, type ItemCommand } from "#renderer/items/item-command.tsx";
import { findItemId } from "#renderer/items/selectable-row.tsx";
import { SelectionBar } from "#renderer/items/selection-bar.tsx";
import { findTileButton, TileGrid } from "#renderer/items/tile-grid.tsx";
import { useListFocus } from "#renderer/items/use-list-focus.ts";
import { useStore } from "#renderer/store.ts";
import { formatCount } from "#renderer/usage/format-usage.ts";
import { useOfferListing } from "#renderer/viewer/viewer-listing.ts";
import { rememberVisit } from "#renderer/visits.ts";

const noEntries: readonly Entry[] = [];

function countItems(count: number) {
  return `${formatCount(count)} ${count === 1 ? "item" : "items"}`;
}

function FilesFooter({ total, selectedCount }: { total: number; selectedCount: number }) {
  return (
    <footer className="flex h-9 shrink-0 items-center border-t border-line px-3.5 text-muted tabular-nums">
      {selectedCount > 0
        ? `${formatCount(selectedCount)} of ${countItems(total)} selected`
        : countItems(total)}
    </footer>
  );
}

function toSummary({ kind, id, name }: Entry): EntrySummary {
  return { kind, id, name };
}

export function FilesPage({ folderId }: { folderId: string | null }) {
  const navigate = useNavigate();
  const filter = useStore(filesFilter);
  const sorting = useStore(fileSorting);
  const layout = useStore(filesLayout);
  const reveal = useStore(fileReveal);
  const { page, query, loadMore } = useFilePage({
    folderId,
    filter,
    sorting,
    reveal: reveal?.itemId,
  });
  const shown = page?.entries ?? noEntries;
  const files = useMemo(
    () => shown.flatMap((entry) => (entry.kind === "folder" ? [] : [entry])),
    [shown],
  );
  const folder = useFolderTrail(folderId).at(-1);
  const total = page?.total ?? 0;
  useOfferListing({
    name: folder ? getFolderName(folder) : "Files",
    files,
    total: page?.fileTotal ?? 0,
    loadMore,
  });
  const isEmpty = total === 0 && page !== undefined && filter.length === 0;
  const [selection] = useState(createFileSelection);
  const selectionState = useStore(selection);
  const selected = shown.filter(({ id }) => isFileSelected(selectionState, id));
  const selectedIds = new Set(selected.map(({ id }) => id));
  const selectedCount = countSelected(selectionState, total);
  useEscape(selectedCount > 0, () => selection.clear());
  const { listRef, rowRef, createFinalFocus } = useListFocus(shown, findTileButton);

  const revealFiles = useRevealFiles(folderId);
  useEffect(() => {
    if (folderId !== null) rememberVisit(folderId);
  }, [folderId]);
  const { dropProps, overlay } = useImageDrop(revealFiles, { pastesAnywhere: true, folderId });

  useLayoutEffect(() => {
    selection.setLoaded(
      shown.map(({ id }) => id),
      total,
    );
  }, [selection, shown, total]);

  function finalFocusOn(itemId: string): FinalFocus {
    const fallback = createFinalFocus(itemId);
    return () => (listRef.current && findTileButton(listRef.current, itemId)) ?? fallback();
  }

  function resolveSelected(): Promise<readonly EntrySummary[]> {
    const { all, ids } = selection.get();
    if (!all) return Promise.resolve(selected.map(toSummary));
    return callBackend((backend) => backend.ResolveEntries({ query, except: [...ids] }));
  }

  function runOnSelection(command: ItemCommand<EntrySummary>, focusId = selected[0]?.id) {
    const finalFocus = focusId === undefined ? undefined : finalFocusOn(focusId);
    resolveSelected()
      .then((entries) => {
        if (entries.length > 0) command.run(entries, finalFocus);
      })
      .catch(() => toasts.add({ title: "Couldn’t find the selected items. Try again." }));
  }

  function handleKeyDown(event: KeyboardEvent) {
    const isOwn = event.target instanceof Node && event.currentTarget.contains(event.target);
    if (!isOwn || event.target instanceof HTMLInputElement) return;
    if (isCommandKey(event) && event.key.toLowerCase() === "a" && total > 0) {
      selection.selectAll();
    } else {
      const command = findCommand(event.nativeEvent, entryCommands, selectedCount);
      if (!command) return;
      runOnSelection(command, findItemId(event.target));
    }
    event.preventDefault();
  }

  return (
    <div className="relative flex h-full flex-col" onKeyDown={handleKeyDown} {...dropProps}>
      {page && !isEmpty && (
        <HeaderActions>
          <div className="flex items-center gap-1">
            {filter.length === 0 && (
              <AddFilter filter={filter} onChange={filesFilter.set} compact={false} />
            )}
            <SortMenu />
            <LayoutToggle />
          </div>
        </HeaderActions>
      )}
      {!isEmpty && filter.length > 0 && <FilterBar filter={filter} onChange={filesFilter.set} />}
      {shown.length > 0 ? (
        <div className="relative flex min-h-0 flex-1 flex-col">
          <TileGrid
            items={shown}
            look={entryLook}
            layout={layout}
            tileSize="large"
            reveal={reveal}
            selectedIds={selectedIds}
            onSelect={(id, options) => selection.select(id, options)}
            onDeselect={() => selection.clear()}
            onOpen={(entry) => void navigate(entryLink(entry))}
            listRef={listRef}
            tileRef={rowRef}
            onEndReached={loadMore}
            renderMenu={(entry) =>
              selectedIds.has(entry.id) ? (
                <CommandMenuItems
                  commands={entryCommands}
                  count={selectedCount}
                  onRun={(command) => runOnSelection(command, entry.id)}
                />
              ) : (
                <CommandMenuItems
                  commands={entryCommands}
                  count={1}
                  onRun={(command) => command.run([toSummary(entry)], finalFocusOn(entry.id))}
                />
              )
            }
          />
          {selectedCount > 0 && (
            <SelectionBar
              count={selectedCount}
              commands={entryCommands}
              onRun={(command) => runOnSelection(command)}
              onClear={() => selection.clear()}
            />
          )}
        </div>
      ) : (
        page &&
        (isEmpty ? <NoFiles folderId={folderId} /> : <NoMatchingFiles onShowAll={showAllFiles} />)
      )}
      {shown.length > 0 && <FilesFooter total={total} selectedCount={selectedCount} />}
      {overlay}
    </div>
  );
}
