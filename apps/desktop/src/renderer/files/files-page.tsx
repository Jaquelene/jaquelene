import { isCommandKey } from "@jaquelene/ui/keyboard";
import { toasts } from "@jaquelene/ui/toast";
import { useNavigate } from "@tanstack/react-router";
import { type KeyboardEvent, useLayoutEffect, useState } from "react";
import { type NamedFile } from "#bridge/files.ts";
import type { ImageFile } from "#bridge/images.ts";
import { HeaderActions } from "#renderer/app-shell/header-actions.tsx";
import { callBackend } from "#renderer/backend/client.ts";
import { useEscape } from "#renderer/escape.ts";
import { fileCommands } from "#renderer/files/file-commands.ts";
import {
  countSelected,
  createFileSelection,
  isFileSelected,
} from "#renderer/files/file-selection.ts";
import { NoFiles, NoMatchingFiles } from "#renderer/files/files-empty.tsx";
import {
  fileReveal,
  filesFilter,
  showAllFiles,
  useRevealFiles,
} from "#renderer/files/files-view.ts";
import { fileLink } from "#renderer/files/files.ts";
import { AddFilter } from "#renderer/files/filters/add-filter.tsx";
import { FilterBar } from "#renderer/files/filters/filter-bar.tsx";
import { SortMenu } from "#renderer/files/sort-menu.tsx";
import { fileSorting } from "#renderer/files/sorting.ts";
import { useFilePage } from "#renderer/files/use-file-page.ts";
import type { FinalFocus } from "#renderer/final-focus.ts";
import { findTileButton, ImageGrid } from "#renderer/images/image-grid.tsx";
import { useImageDrop } from "#renderer/images/use-image-drop.tsx";
import { CommandMenuItems, findCommand, type ItemCommand } from "#renderer/items/item-command.tsx";
import { findItemId } from "#renderer/items/selectable-row.tsx";
import { SelectionBar } from "#renderer/items/selection-bar.tsx";
import { useListFocus } from "#renderer/items/use-list-focus.ts";
import { useStore } from "#renderer/store.ts";
import { formatCount } from "#renderer/usage/format-usage.ts";

const noFiles: readonly ImageFile[] = [];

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
  const filter = useStore(filesFilter);
  const sorting = useStore(fileSorting);
  const reveal = useStore(fileReveal);
  const {
    page,
    query: fileQuery,
    loadMore,
  } = useFilePage({ filter, sorting, reveal: reveal?.imageId });
  const shown = page?.files ?? noFiles;
  const total = page?.total ?? 0;
  const hasNoFiles = total === 0 && page !== undefined && filter.length === 0;
  const [selection] = useState(createFileSelection);
  const selectionState = useStore(selection);
  const selected = shown.filter(({ id }) => isFileSelected(selectionState, id));
  const selectedIds = new Set(selected.map(({ id }) => id));
  const selectedCount = countSelected(selectionState, total);
  useEscape(selectedCount > 0, () => selection.clear());
  const { listRef, rowRef, createFinalFocus } = useListFocus(shown, findTileButton);

  const revealFiles = useRevealFiles();
  const { dropProps, overlay } = useImageDrop(revealFiles, { pastesAnywhere: true });

  useLayoutEffect(() => {
    selection.setLoaded(
      shown.map(({ id }) => id),
      total,
    );
  }, [selection, shown, total]);

  function finalFocusOn(imageId: string): FinalFocus {
    const fallback = createFinalFocus(imageId);
    return () => (listRef.current && findTileButton(listRef.current, imageId)) ?? fallback();
  }

  function resolveSelected(): Promise<readonly NamedFile[]> {
    const { all, ids } = selection.get();
    if (!all) return Promise.resolve(selected);
    return callBackend((backend) => backend.ResolveFiles({ query: fileQuery, except: [...ids] }));
  }

  function runOnSelection(command: ItemCommand<NamedFile>, focusId = selected[0]?.id) {
    const finalFocus = focusId === undefined ? undefined : finalFocusOn(focusId);
    resolveSelected()
      .then((files) => {
        if (files.length > 0) command.run(files, finalFocus);
      })
      .catch(() => toasts.add({ title: "Couldn’t find the selected files. Try again." }));
  }

  function handleKeyDown(event: KeyboardEvent) {
    const isOwn = event.target instanceof Node && event.currentTarget.contains(event.target);
    if (!isOwn || event.target instanceof HTMLInputElement) return;
    if (isCommandKey(event) && event.key.toLowerCase() === "a" && total > 0) {
      selection.selectAll();
    } else {
      const command = findCommand(event.nativeEvent, fileCommands, selectedCount);
      if (!command) return;
      runOnSelection(command, findItemId(event.target));
    }
    event.preventDefault();
  }

  return (
    <div className="relative flex h-full flex-col" onKeyDown={handleKeyDown} {...dropProps}>
      {page && !hasNoFiles && (
        <HeaderActions>
          <div className="flex items-center gap-1">
            {filter.length === 0 && (
              <AddFilter filter={filter} onChange={filesFilter.set} compact={false} />
            )}
            <SortMenu />
          </div>
        </HeaderActions>
      )}
      {!hasNoFiles && filter.length > 0 && <FilterBar filter={filter} onChange={filesFilter.set} />}
      {shown.length > 0 ? (
        <div className="relative flex min-h-0 flex-1 flex-col">
          <ImageGrid
            tileSize="large"
            images={shown}
            reveal={reveal}
            selectedIds={selectedIds}
            onSelect={(id, options) => selection.select(id, options)}
            onDeselect={() => selection.clear()}
            onOpen={(fileId) => void navigate(fileLink(fileId))}
            listRef={listRef}
            tileRef={rowRef}
            onEndReached={loadMore}
            renderMenu={(file) =>
              selectedIds.has(file.id) ? (
                <CommandMenuItems
                  commands={fileCommands}
                  count={selectedCount}
                  onRun={(command) => runOnSelection(command, file.id)}
                />
              ) : (
                <CommandMenuItems
                  commands={fileCommands}
                  count={1}
                  onRun={(command) => command.run([file], finalFocusOn(file.id))}
                />
              )
            }
          />
          {selectedCount > 0 && (
            <SelectionBar
              count={selectedCount}
              commands={fileCommands}
              onRun={(command) => runOnSelection(command)}
              onClear={() => selection.clear()}
            />
          )}
        </div>
      ) : (
        page && (hasNoFiles ? <NoFiles /> : <NoMatchingFiles onShowAll={showAllFiles} />)
      )}
      {shown.length > 0 && <FilesFooter total={total} selectedCount={selectedCount} />}
      {overlay}
    </div>
  );
}
