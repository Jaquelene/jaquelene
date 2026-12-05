import Image01Icon from "@hugeicons-pro/core-stroke-rounded/Image01Icon";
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
import { type NamedFile } from "#bridge/files.ts";
import { getImageName, type ImageFile } from "#bridge/images.ts";
import { imageUrl } from "#renderer/images/images.ts";
import { type Box, findNeighbor, justify } from "#renderer/images/justify.ts";
import { findItemId } from "#renderer/items/selectable-row.tsx";
import type { SelectOptions } from "#renderer/items/selection.ts";
import { useElementWidth } from "#renderer/use-element-width.ts";

const captionHeight = 28;
const contentPadding = 12;
const overscanRows = 2;
const endThresholdRows = 3;
const tileGap = 12;
const spacing = { gap: tileGap, rowGap: tileGap + captionHeight };
const tileSizes = {
  small: { targetHeight: 130, maxHeight: 190 },
  large: { targetHeight: 200, maxHeight: 320 },
};
const only: SelectOptions = { extend: false, toggle: false };

function aspectOf({ width, height }: ImageFile) {
  return width > 0 && height > 0 ? Math.min(3, Math.max(0.5, width / height)) : 1;
}

export function findTileButton(container: Element, imageId: string) {
  return container.querySelector<HTMLElement>(`[data-item-id="${CSS.escape(imageId)}"] > button`);
}

export interface Reveal {
  imageId: string;
}

interface PendingTile {
  imageId: string;
  focus: boolean;
  block: ScrollLogicalPosition;
}

export function useRevealAdded(beforeReveal: () => void) {
  const [reveal, setReveal] = useState<Reveal>();

  function revealAdded(added: readonly NamedFile[]) {
    const last = added.at(-1);
    if (!last) return;
    beforeReveal();
    setReveal({ imageId: last.id });
  }

  return { reveal, revealAdded };
}

interface Props {
  images: readonly ImageFile[];
  reveal?: Reveal | undefined;
  selectedIds: ReadonlySet<string>;
  onSelect: (imageId: string, options: SelectOptions) => void;
  onDeselect?: () => void;
  onOpen?: (imageId: string) => void;
  renderMenu?: (image: ImageFile) => ReactNode;
  listRef?: RefObject<HTMLDivElement | null>;
  tileRef?: (tile: HTMLDivElement) => () => void;
  tileSize: keyof typeof tileSizes;
  onEndReached?: () => void;
}

export function ImageGrid({
  images,
  reveal,
  selectedIds,
  onSelect,
  onDeselect,
  onOpen,
  renderMenu,
  listRef,
  tileRef,
  tileSize,
  onEndReached,
}: Props) {
  const scroller = useRef<HTMLDivElement>(null);
  const container = useRef<HTMLDivElement>(null);
  const width = useElementWidth(container);
  const { boxes, rows, height } = useMemo(
    () => justify(images.map(aspectOf), { width, ...spacing, ...tileSizes[tileSize] }),
    [images, width, tileSize],
  );
  const revealed = useRef<Reveal>(undefined);
  const hasScrolledToSelection = useRef(false);
  const [pending, setPending] = useState<PendingTile>();
  const [focusedId, setFocusedId] = useState<string>();

  function rowOf(imageId: string | undefined) {
    const index = images.findIndex(({ id }) => id === imageId);
    return index < 0 ? -1 : rows.findIndex(({ end }) => index < end);
  }

  const pinnedRows = [rowOf(pending?.imageId), rowOf(focusedId)].filter((row) => row >= 0);
  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => scroller.current,
    estimateSize: (index) => (rows[index]?.height ?? 0) + spacing.rowGap,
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
    const button = findTileButton(container.current, pending.imageId);
    if (!button) return;
    button.scrollIntoView({ block: pending.block });
    if (pending.focus) button.focus({ preventScroll: true });
    setPending(undefined);
  }, [pending, rows]);

  useLayoutEffect(() => {
    if (!reveal || reveal === revealed.current) return;
    if (!images.some(({ id }) => id === reveal.imageId)) return;
    revealed.current = reveal;
    setPending({ imageId: reveal.imageId, focus: true, block: "nearest" });
    onSelect(reveal.imageId, only);
  }, [reveal, images, onSelect]);

  useLayoutEffect(() => {
    if (hasScrolledToSelection.current || width === 0) return;
    hasScrolledToSelection.current = true;
    const [selectedId] = selectedIds;
    if (selectedId !== undefined)
      setPending({ imageId: selectedId, focus: false, block: "center" });
  }, [width, selectedIds]);

  function setScroller(element: HTMLDivElement | null) {
    scroller.current = element;
    if (listRef) listRef.current = element;
  }

  function handleKeyDown(event: KeyboardEvent) {
    const imageId = findItemId(event.target);
    if (imageId === undefined || event.altKey || isCommandKey(event)) return;
    if (event.key === "Enter" && onOpen) {
      event.preventDefault();
      onOpen(imageId);
      return;
    }
    const index = images.findIndex(({ id }) => id === imageId);
    const neighbor = findNeighbor(boxes, index, event.key);
    const target = neighbor === undefined ? undefined : images[neighbor];
    if (!target) return;
    event.preventDefault();
    setPending({ imageId: target.id, focus: true, block: "nearest" });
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

  return (
    <ScrollArea
      ref={setScroller}
      className="min-h-0 flex-1"
      contentClassName="p-3"
      onKeyDown={handleKeyDown}
      onClick={handleClick}
      onFocus={handleFocus}
    >
      <div ref={container} className="relative" style={{ height: height + captionHeight }}>
        {visibleIndexes.map((index) => {
          const image = images[index];
          const box = boxes[index];
          return (
            image &&
            box && (
              <ImageTile
                key={image.id}
                tileRef={tileRef}
                image={image}
                box={box}
                isSelected={selectedIds.has(image.id)}
                onSelect={(options) => onSelect(image.id, options)}
                onOpen={() => onOpen?.(image.id)}
                menu={renderMenu?.(image)}
              />
            )
          );
        })}
      </div>
    </ScrollArea>
  );
}

interface TileProps {
  tileRef: ((tile: HTMLDivElement) => () => void) | undefined;
  image: ImageFile;
  box: Box;
  isSelected: boolean;
  onSelect: (options: SelectOptions) => void;
  onOpen: () => void;
  menu: ReactNode;
}

function ImageTile({ tileRef, image, box, isSelected, onSelect, onOpen, menu }: TileProps) {
  const name = getImageName(image);

  function selectIfUnselected() {
    if (!isSelected) onSelect(only);
  }

  const tile = (
    <div
      ref={tileRef}
      data-item-id={image.id}
      className="group absolute"
      style={{ left: box.left, top: box.top, width: box.width }}
      onContextMenu={selectIfUnselected}
    >
      <button
        type="button"
        aria-pressed={isSelected}
        title={name}
        className="group/tile flex w-full flex-col text-left outline-none"
        onClick={(event) => onSelect({ extend: event.shiftKey, toggle: isCommandKey(event) })}
        onDoubleClick={onOpen}
      >
        <span
          className={`relative block overflow-hidden rounded-md bg-fill outline-2 outline-offset-2 ${isSelected ? "outline-accent" : "outline-transparent group-hover:outline-subtle group-focus-visible/tile:outline-muted"}`}
          style={{ height: box.height }}
        >
          <img
            src={imageUrl(image.id, Math.max(box.width, box.height))}
            alt=""
            loading="lazy"
            decoding="async"
            className="size-full object-cover"
          />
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
          <HugeiconsIcon icon={Image01Icon} className="size-3.5 shrink-0" />
          <span className="truncate">{name}</span>
        </span>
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
