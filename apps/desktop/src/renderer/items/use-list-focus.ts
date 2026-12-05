import { type RefObject, useCallback, useLayoutEffect, useRef } from "react";
import type { ListItem } from "#renderer/items/list-item.ts";
import { findItemId, findItemLink } from "#renderer/items/selectable-row.tsx";

function findNearest(items: readonly ListItem[], id: string, remaining: readonly ListItem[]) {
  const remainingIds = new Set(remaining.map((item) => item.id));
  const isRemaining = (item: ListItem) => remainingIds.has(item.id);
  const index = items.findIndex((item) => item.id === id);
  return items.slice(index).find(isRemaining) ?? items.slice(0, index).findLast(isRemaining);
}

type FindItemElement = (container: Element, id: string) => HTMLElement | null;

export function useListFocus(
  items: readonly ListItem[],
  focusWhenEmpty: RefObject<HTMLElement | null> | undefined,
  findItemElement: FindItemElement = findItemLink,
) {
  const listRef = useRef<HTMLDivElement>(null);
  const currentItems = useRef(items);
  const focusedRemovedId = useRef<string>(undefined);

  const rowRef = useCallback(
    (row: HTMLDivElement) => () => {
      if (row.contains(document.activeElement)) focusedRemovedId.current = findItemId(row);
    },
    [],
  );

  function findNearestElement(previousItems: readonly ListItem[], id: string) {
    const nearest = findNearest(previousItems, id, currentItems.current);
    if (!nearest) return focusWhenEmpty?.current ?? null;
    return listRef.current && findItemElement(listRef.current, nearest.id);
  }

  function createFinalFocus(id: string) {
    return () =>
      currentItems.current.some((item) => item.id === id) || findNearestElement(items, id);
  }

  useLayoutEffect(() => {
    const previousItems = currentItems.current;
    const removedId = focusedRemovedId.current;
    currentItems.current = items;
    focusedRemovedId.current = undefined;
    if (removedId !== undefined) findNearestElement(previousItems, removedId)?.focus();
  });

  return { listRef, rowRef, createFinalFocus };
}
