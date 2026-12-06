import { useLayoutEffect, useRef } from "react";
import { createStore } from "#renderer/store.ts";

export interface ViewerListing {
  readonly fileIds: readonly string[];
  readonly loadMore: () => void;
}

export const viewerListing = createStore<ViewerListing | null>(null);

export function useOfferListing(fileIds: readonly string[], loadMore: () => void) {
  const latestLoadMore = useRef(loadMore);

  useLayoutEffect(() => {
    latestLoadMore.current = loadMore;
  });

  useLayoutEffect(() => {
    const listing = { fileIds, loadMore: () => latestLoadMore.current() };
    viewerListing.set(listing);
    return () => {
      if (viewerListing.get() === listing) viewerListing.set(null);
    };
  }, [fileIds]);
}

export function findRemainingNeighbor(fileId: string, removed: ReadonlySet<string>) {
  const fileIds = viewerListing.get()?.fileIds ?? [];
  const index = fileIds.indexOf(fileId);
  if (index < 0) return undefined;
  const isRemaining = (id: string) => !removed.has(id);
  return (
    fileIds.slice(index + 1).find(isRemaining) ?? fileIds.slice(0, index).findLast(isRemaining)
  );
}
