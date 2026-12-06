import { useLayoutEffect, useMemo, useRef } from "react";
import type { Entry, ListedFile } from "#bridge/entries.ts";
import type { Filter } from "#bridge/file-query.ts";
import { useFolderName } from "#renderer/files/folders.ts";
import { fileSorting } from "#renderer/files/sorting.ts";
import { useFilePage } from "#renderer/files/use-file-page.ts";
import { useListedFile } from "#renderer/files/use-listed-file.ts";
import { createStore, type Store, useStore } from "#renderer/store.ts";

export interface ViewerListing {
  readonly name: string;
  readonly files: readonly ListedFile[];
  readonly total: number;
  readonly loadMore: () => void;
}

const offeredListing = createStore<ViewerListing | null>(null);
const shownListing = createStore<ViewerListing | null>(null);
const noFilter: Filter = [];
const noEntries: readonly Entry[] = [];

export function useWithoutFolders(entries: readonly Entry[] = noEntries) {
  return useMemo(
    () => entries.flatMap((entry) => (entry.kind === "folder" ? [] : [entry])),
    [entries],
  );
}

function useStableListing({ name, files, total, loadMore }: ViewerListing) {
  const latestLoadMore = useRef(loadMore);

  useLayoutEffect(() => {
    latestLoadMore.current = loadMore;
  });

  return useMemo(
    () => ({ name, files, total, loadMore: () => latestLoadMore.current() }),
    [name, files, total],
  );
}

function usePublish(store: Store<ViewerListing | null>, listing: ViewerListing | null) {
  useLayoutEffect(() => {
    store.set(listing);
    return () => {
      if (store.get() === listing) store.set(null);
    };
  }, [store, listing]);
}

export function useOfferListing(listing: ViewerListing) {
  usePublish(offeredListing, useStableListing(listing));
}

function useFolderListing(fileId: string, isNeeded: boolean) {
  const folderId = useListedFile(fileId)?.folderId;
  const isActive = isNeeded && folderId !== undefined;
  const { page, loadMore } = useFilePage({
    folderId: folderId ?? null,
    filter: noFilter,
    sorting: useStore(fileSorting),
    reveal: fileId,
    isActive,
  });
  const listing = useStableListing({
    name: useFolderName(folderId ?? null),
    files: useWithoutFolders(page?.entries),
    total: page?.fileTotal ?? 0,
    loadMore,
  });
  return isActive && page ? listing : null;
}

export function useViewerListing(fileId: string) {
  const offered = useStore(offeredListing);
  const isOffered = offered?.files.some(({ id }) => id === fileId) ?? false;
  const folderListing = useFolderListing(fileId, !isOffered);
  const listing = isOffered ? offered : folderListing;
  usePublish(shownListing, listing);
  return listing;
}

export function findRemainingNeighbor(fileId: string, removed: ReadonlySet<string>) {
  const files = shownListing.get()?.files ?? [];
  const index = files.findIndex(({ id }) => id === fileId);
  if (index < 0) return undefined;
  const isRemaining = ({ id }: ListedFile) => !removed.has(id);
  const neighbor =
    files.slice(index + 1).find(isRemaining) ?? files.slice(0, index).findLast(isRemaining);
  return neighbor?.id;
}
