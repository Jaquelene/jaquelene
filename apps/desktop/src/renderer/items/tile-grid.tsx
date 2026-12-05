import Tick02Icon from "@hugeicons-pro/core-stroke-rounded/Tick02Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { ContextMenu } from "@jaquelene/ui/context-menu";
import { isCommandKey } from "@jaquelene/ui/keyboard";
import { ScrollArea } from "@jaquelene/ui/scroll-area";
import { defaultRangeExtractor, useVirtualizer } from "@tanstack/react-virtual";
import {
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type RefObject,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { findItemId } from "#renderer/items/selectable-row.tsx";
import type { SelectOptions } from "#renderer/items/selection.ts";
import { type Box, findNeighbor, justify, stack } from "#renderer/items/tile-layout.ts";
import { useElementWidth } from "#renderer/use-element-width.ts";

const captionHeight = 28;
const rowHeight = 40;
const rowPreviewSize = 28;
const contentPadding = 12;
const overscanRows = 2;
const endThresholdRows = 3;
const tileGap = 12;
const tileSizes = {
  small: { targetHeight: 130, maxHeight: 190 },
  large: { targetHeight: 200, maxHeight: 320 },
};
const only: SelectOptions = { extend: false, toggle: false };

export type TileLayout = "grid" | "list";

export function findTileButton(container: Element, itemId: string) {
  return container.querySelector<HTMLElement>(`[data-item-id="${CSS.escape(itemId)}"] > button`);
}

export interface Reveal {
  itemId: string;
}

export function useRevealAdded(beforeReveal: () => void) {
  const [reveal, setReveal] = useState<Reveal>();

  function revealAdded(added: readonly { id: string }[]) {
    const last = added.at(-1);
    if (!last) return;
    beforeReveal();
    setReveal({ itemId: last.id });
  }

  return { reveal, revealAdded };
}

export interface TileLook<Item> {
  label: (item: Item) => string;
  icon: (item: Item) => ReactNode;
  aspect: (item: Item) => number;
  preview: (item: Item, box: Box) => ReactNode;
  detail?: (item: Item) => ReactNode;
}

interface PendingTile {
  itemId: string;
  focus: boolean;
  block: ScrollLogicalPosition;
}

interface Props<Item extends { id: string }> {
  items: readonly Item[];
  look: TileLook<Item>;
  layout?: TileLayout;
  tileSize: keyof typeof tileSizes;
  reveal?: Reveal | undefined;
  selectedIds: ReadonlySet<string>;
  onSelect: (itemId: string, options: SelectOptions) => void;
  onDeselect?: () => void;
  onOpen?: (item: Item) => void;
  renderMenu?: (item: Item) => ReactNode;
  listRef?: RefObject<HTMLDivElement | null>;
  tileRef?: (tile: HTMLDivElement) => () => void;
  onEndReached?: () => void;
}

export function TileGrid<Item extends { id: string }>({
  items,
  look,
  layout = "grid",
  tileSize,
  reveal,
  selectedIds,
  onSelect,
  onDeselect,
  onOpen,
  renderMenu,
  listRef,
  tileRef,
  onEndReached,
}: Props<Item>) {
  const scroller = useRef<HTMLDivElement>(null);
  const container = useRef<HTMLDivElement>(null);
  const width = useElementWidth(container);
  const isGrid = layout === "grid";
  const rowGap = isGrid ? tileGap + captionHeight : 0;
  const { boxes, rows, height } = useMemo(
    () =>
      isGrid
        ? justify(items.map(look.aspect), {
            width,
            gap: tileGap,
            rowGap,
            ...tileSizes[tileSize],
          })
        : stack(items.length, { width, rowHeight }),
    [isGrid, items, look, width, rowGap, tileSize],
  );
  const revealed = useRef<Reveal>(undefined);
  const hasScrolledToSelection = useRef(false);
  const [pending, setPending] = useState<PendingTile>();
  const [focusedId, setFocusedId] = useState<string>();

  function rowOf(itemId: string | undefined) {
    const index = items.findIndex(({ id }) => id === itemId);
    return index < 0 ? -1 : rows.findIndex(({ end }) => index < end);
  }

  const pinnedRows = [rowOf(pending?.itemId), rowOf(focusedId)].filter((row) => row >= 0);
  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => scroller.current,
    estimateSize: (index) => (rows[index]?.height ?? 0) + rowGap,
    paddingStart: contentPadding,
    overscan: overscanRows,
    rangeExtractor: (range) =>
      [...new Set([...defaultRangeExtractor(range), ...pinnedRows])].sort((a, b) => a - b),
  });
  const lastVisibleRow = virtualizer.range?.endIndex ?? -1;

  useLayoutEffect(() => {
    virtualizer.measure();
  }, [virtualizer, rows]);

  useEffect(() => {
    if (rows.length > 0 && lastVisibleRow >= rows.length - endThresholdRows) onEndReached?.();
  }, [lastVisibleRow, rows.length, onEndReached]);

  useLayoutEffect(() => {
    if (!pending || !container.current) return;
    const button = findTileButton(container.current, pending.itemId);
    if (!button) return;
    button.scrollIntoView({ block: pending.block });
    if (pending.focus) button.focus({ preventScroll: true });
    setPending(undefined);
  }, [pending, rows]);

  useLayoutEffect(() => {
    if (!reveal || reveal === revealed.current) return;
    if (!items.some(({ id }) => id === reveal.itemId)) return;
    revealed.current = reveal;
    setPending({ itemId: reveal.itemId, focus: true, block: "nearest" });
    onSelect(reveal.itemId, only);
  }, [reveal, items, onSelect]);

  useLayoutEffect(() => {
    if (hasScrolledToSelection.current || width === 0) return;
    hasScrolledToSelection.current = true;
    const [selectedId] = selectedIds;
    if (selectedId !== undefined) setPending({ itemId: selectedId, focus: false, block: "center" });
  }, [width, selectedIds]);

  function setScroller(element: HTMLDivElement | null) {
    scroller.current = element;
    if (listRef) listRef.current = element;
  }

  function handleKeyDown(event: KeyboardEvent) {
    const itemId = findItemId(event.target);
    if (itemId === undefined || event.altKey || isCommandKey(event)) return;
    const index = items.findIndex(({ id }) => id === itemId);
    const item = items[index];
    if (event.key === "Enter" && onOpen && item) {
      event.preventDefault();
      onOpen(item);
      return;
    }
    const neighbor = findNeighbor(boxes, index, event.key);
    const target = neighbor === undefined ? undefined : items[neighbor];
    if (!target) return;
    event.preventDefault();
    setPending({ itemId: target.id, focus: true, block: "nearest" });
    onSelect(target.id, { extend: event.shiftKey, toggle: false });
  }

  function handleClick(event: MouseEvent) {
    const { target, currentTarget } = event;
    const isBackground =
      target instanceof Node && currentTarget.contains(target) && findItemId(target) === undefined;
    if (isBackground && !event.shiftKey && !isCommandKey(event)) onDeselect?.();
  }

  function handleFocus(event: FocusEvent) {
    setFocusedId(findItemId(event.target));
  }

  const visibleIndexes = virtualizer.getVirtualItems().flatMap(({ index }) => {
    const row = rows[index];
    return row
      ? Array.from({ length: row.end - row.start }, (_, offset) => row.start + offset)
      : [];
  });
  const Tile = isGrid ? GridTile : ListRow;

  return (
    <ScrollArea
      ref={setScroller}
      className="min-h-0 flex-1"
      contentClassName="p-3"
      onKeyDown={handleKeyDown}
      onClick={handleClick}
      onFocus={handleFocus}
    >
      <div
        ref={container}
        className="relative"
        style={{ height: height + (isGrid ? captionHeight : 0) }}
      >
        {visibleIndexes.map((index) => {
          const item = items[index];
          const box = boxes[index];
          return (
            item &&
            box && (
              <Tile
                key={item.id}
                tileRef={tileRef}
                item={item}
                look={look}
                box={box}
                isSelected={selectedIds.has(item.id)}
                onSelect={(options) => onSelect(item.id, options)}
                onOpen={() => onOpen?.(item)}
                menu={renderMenu?.(item)}
              />
            )
          );
        })}
      </div>
    </ScrollArea>
  );
}

interface TileProps<Item extends { id: string }> {
  tileRef: ((tile: HTMLDivElement) => () => void) | undefined;
  item: Item;
  look: TileLook<Item>;
  box: Box;
  isSelected: boolean;
  onSelect: (options: SelectOptions) => void;
  onOpen: () => void;
  menu: ReactNode;
}

function TileFrame<Item extends { id: string }>({
  tileRef,
  item,
  look,
  box,
  isSelected,
  onSelect,
  onOpen,
  menu,
  children,
}: TileProps<Item> & { children: ReactNode }) {
  const tile = (
    <div
      ref={tileRef}
      data-item-id={item.id}
      className="group absolute"
      style={{ left: box.left, top: box.top, width: box.width }}
      onContextMenu={() => {
        if (!isSelected) onSelect(only);
      }}
    >
      <button
        type="button"
        aria-pressed={isSelected}
        title={look.label(item)}
        className="group/tile flex w-full text-left outline-none"
        onClick={(event) => onSelect({ extend: event.shiftKey, toggle: isCommandKey(event) })}
        onDoubleClick={onOpen}
      >
        {children}
      </button>
    </div>
  );

  if (!menu) return tile;
  return (
    <ContextMenu.Root>
      <ContextMenu.Trigger render={tile} />
      <ContextMenu.Content>{menu}</ContextMenu.Content>
    </ContextMenu.Root>
  );
}

const outline = (isSelected: boolean) =>
  isSelected
    ? "outline-accent"
    : "outline-transparent group-hover:outline-subtle group-focus-visible/tile:outline-muted";

function GridTile<Item extends { id: string }>(props: TileProps<Item>) {
  const { item, look, box, isSelected } = props;
  return (
    <TileFrame {...props}>
      <span className="flex w-full flex-col">
        <span
          className={`relative block overflow-hidden rounded-md bg-fill outline-2 outline-offset-2 ${outline(isSelected)}`}
          style={{ height: box.height }}
        >
          {look.preview(item, box)}
          {isSelected && (
            <>
              <span className="absolute inset-0 bg-accent/15" />
              <span className="absolute top-1.5 left-1.5 grid size-5 place-items-center rounded-full bg-accent text-on-accent shadow-sm">
                <HugeiconsIcon icon={Tick02Icon} className="size-3" strokeWidth={2.5} />
              </span>
            </>
          )}
        </span>
        <span
          className="flex min-w-0 items-center gap-1.5 px-1 text-muted group-aria-pressed/tile:text-foreground"
          style={{ height: captionHeight }}
        >
          {look.icon(item)}
          <span className="truncate">{look.label(item)}</span>
        </span>
      </span>
    </TileFrame>
  );
}

function ListRow<Item extends { id: string }>(props: TileProps<Item>) {
  const { item, look, box, isSelected } = props;
  return (
    <TileFrame {...props}>
      <span
        className={`flex w-full min-w-0 items-center gap-3 rounded-md px-2 outline-2 -outline-offset-2 ${isSelected ? "bg-accent/15 outline-accent" : "outline-transparent group-hover:bg-fill group-focus-visible/tile:outline-muted"}`}
        style={{ height: box.height }}
      >
        <span
          className="relative shrink-0 overflow-hidden rounded-sm bg-fill"
          style={{ width: rowPreviewSize, height: rowPreviewSize }}
        >
          {look.preview(item, { left: 0, top: 0, width: rowPreviewSize, height: rowPreviewSize })}
        </span>
        <span className="min-w-0 flex-1 truncate">{look.label(item)}</span>
        {look.detail && (
          <span className="shrink-0 text-muted tabular-nums">{look.detail(item)}</span>
        )}
      </span>
    </TileFrame>
  );
}
