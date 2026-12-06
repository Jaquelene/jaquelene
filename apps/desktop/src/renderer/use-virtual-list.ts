import { useVirtualizer } from "@tanstack/react-virtual";

export function useVirtualList<ScrollElement extends Element>(
  options: Parameters<typeof useVirtualizer<ScrollElement, Element>>[0],
) {
  const virtualizer = useVirtualizer(options);
  return {
    virtualItems: virtualizer.getVirtualItems(),
    totalSize: virtualizer.getTotalSize(),
    lastVisibleIndex: virtualizer.calculateRange()?.endIndex ?? -1,
    scrollDirection: virtualizer.scrollDirection,
    measure: virtualizer.measure,
    measureElement: virtualizer.measureElement,
    scrollToIndex: virtualizer.scrollToIndex,
    scrollToOffset: virtualizer.scrollToOffset,
    scrollToEnd: virtualizer.scrollToEnd,
  };
}
