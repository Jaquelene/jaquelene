import { useLayoutEffect, useRef } from "react";
import type { ListedFile } from "#bridge/entries.ts";
import { createStore } from "#renderer/store.ts";

export interface ViewerListing {
  readonly name: string;
  readonly files: readonly ListedFile[];
  readonly total: number;
  readonly loadMore: () => void;
}

export const viewerListing = createStore<ViewerListing | null>(null);

export function useOfferListing({ name, files, total, loadMore }: ViewerListing) {
  const latestLoadMore = useRef(loadMore);

  useLayoutEffect(() => {
    latestLoadMore.current = loadMore;
  });

  useLayoutEffect(() => {
    const listing = { name, files, total, loadMore: () => latestLoadMore.current() };
    viewerListing.set(listing);
    return () => {
      if (viewerListing.get() === listing) viewerListing.set(null);
    };
  }, [name, files, total]);
}

export function findRemainingNeighbor(fileId: string, removed: ReadonlySet<string>) {
  const files = viewerListing.get()?.files ?? [];
  const index = files.findIndex(({ id }) => id === fileId);
  if (index < 0) return undefined;
  const isRemaining = ({ id }: ListedFile) => !removed.has(id);
  const neighbor =
    files.slice(index + 1).find(isRemaining) ?? files.slice(0, index).findLast(isRemaining);
  return neighbor?.id;
}
