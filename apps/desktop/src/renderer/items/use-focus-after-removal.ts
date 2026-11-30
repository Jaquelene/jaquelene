import { type RefObject, useLayoutEffect, useRef } from "react";
import type { ListItem } from "#renderer/items/list-item.ts";
import { findItemId, findItemLink } from "#renderer/items/selectable-row.tsx";

function findNearest(order: readonly string[], id: string, remaining: ReadonlySet<string>) {
  const index = order.indexOf(id);
  const isRemaining = (candidate: string) => remaining.has(candidate);
  return order.slice(index).find(isRemaining) ?? order.slice(0, index).findLast(isRemaining);
}

export function useFocusAfterRemoval(
  items: readonly ListItem[],
  focusWhenEmpty: RefObject<HTMLElement | null>,
) {
  const listRef = useRef<HTMLDivElement>(null);
  const order = useRef<readonly string[]>([]);
  const focusedRemovedId = useRef<string>(undefined);

  function rowRef(row: HTMLDivElement) {
    return () => {
      if (row.contains(document.activeElement)) focusedRemovedId.current = findItemId(row);
    };
  }

  useLayoutEffect(() => {
    const previousOrder = order.current;
    const removedId = focusedRemovedId.current;
    order.current = items.map(({ id }) => id);
    focusedRemovedId.current = undefined;
    if (removedId === undefined) return;

    const nearestId = findNearest(previousOrder, removedId, new Set(order.current));
    if (nearestId === undefined) focusWhenEmpty.current?.focus();
    else if (listRef.current) findItemLink(listRef.current, nearestId)?.focus();
  }, [items, focusWhenEmpty]);

  return { listRef, rowRef };
}
