import Image01Icon from "@hugeicons-pro/core-stroke-rounded/Image01Icon";
import MoreHorizontalIcon from "@hugeicons-pro/core-stroke-rounded/MoreHorizontalIcon";
import Tick02Icon from "@hugeicons-pro/core-stroke-rounded/Tick02Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { ContextMenu } from "@jaquelene/ui/context-menu";
import { IconButton } from "@jaquelene/ui/icon-button";
import { isCommandKey } from "@jaquelene/ui/keyboard";
import { Menu } from "@jaquelene/ui/menu";
import { ScrollArea } from "@jaquelene/ui/scroll-area";
import { type KeyboardEvent, type MouseEvent, type ReactNode, useRef } from "react";
import type { Asset } from "#bridge/assets.ts";
import { assetUrl, getImageName } from "#renderer/assets/assets.ts";
import { type Box, findNeighbor, justify } from "#renderer/assets/justify.ts";
import type { SelectOptions } from "#renderer/items/selection.ts";
import { useElementWidth } from "#renderer/use-element-width.ts";

const captionHeight = 28;
const tileGap = 8;
const layout = { targetHeight: 130, maxHeight: 190, gap: tileGap, rowGap: tileGap + captionHeight };
const only: SelectOptions = { extend: false, toggle: false };

function aspectOf({ width, height }: Asset) {
  return width > 0 && height > 0 ? Math.min(3, Math.max(0.5, width / height)) : 1;
}

function findTile(target: EventTarget) {
  return target instanceof Element ? target.closest<HTMLElement>("[data-tile-index]") : null;
}

interface Props {
  images: readonly Asset[];
  selectedIds: ReadonlySet<string>;
  onSelect: (assetId: string, options: SelectOptions) => void;
  onDeselect?: () => void;
  onOpen?: (assetId: string) => void;
  renderMenu?: (image: Asset) => ReactNode;
}

export function ImageGrid({
  images,
  selectedIds,
  onSelect,
  onDeselect,
  onOpen,
  renderMenu,
}: Props) {
  const container = useRef<HTMLDivElement>(null);
  const width = useElementWidth(container);
  const { boxes, height } = justify(images.map(aspectOf), { width, ...layout });

  function handleKeyDown(event: KeyboardEvent) {
    const tile = findTile(event.target);
    if (!tile || event.altKey || isCommandKey(event)) return;
    const index = Number(tile.dataset.tileIndex);
    const image = images[index];
    if (event.key === "Enter" && image && onOpen) {
      event.preventDefault();
      onOpen(image.id);
      return;
    }
    const neighbor = findNeighbor(boxes, index, event.key);
    const target = neighbor === undefined ? undefined : images[neighbor];
    if (!target) return;
    event.preventDefault();
    container.current
      ?.querySelector<HTMLElement>(`[data-tile-index="${neighbor}"] button`)
      ?.focus();
    onSelect(target.id, { extend: event.shiftKey, toggle: false });
  }

  function handleClick(event: MouseEvent) {
    const { target, currentTarget } = event;
    const isBackground =
      target instanceof Node && currentTarget.contains(target) && !findTile(target);
    if (isBackground && !event.shiftKey && !isCommandKey(event)) onDeselect?.();
  }

  return (
    <ScrollArea
      className="min-h-0 flex-1"
      contentClassName="p-3"
      onKeyDown={handleKeyDown}
      onClick={handleClick}
    >
      <div ref={container} className="relative" style={{ height: height + captionHeight }}>
        {images.map((image, index) => {
          const box = boxes[index];
          return (
            box && (
              <ImageTile
                key={image.id}
                index={index}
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
  index: number;
  image: Asset;
  box: Box;
  isSelected: boolean;
  onSelect: (options: SelectOptions) => void;
  onOpen: () => void;
  menu: ReactNode;
}

function ImageTile({ index, image, box, isSelected, onSelect, onOpen, menu }: TileProps) {
  const name = getImageName(image);

  function selectIfUnselected() {
    if (!isSelected) onSelect(only);
  }

  const tile = (
    <div
      data-tile-index={index}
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
          className="relative block overflow-hidden rounded-md bg-fill outline-2 outline-offset-2 outline-transparent group-hover:outline-muted group-focus-visible/tile:outline-muted group-aria-pressed/tile:outline-accent"
          style={{ height: box.height }}
        >
          <img
            src={assetUrl(image.id, Math.max(box.width, box.height))}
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
      {menu && (
        <div className="absolute top-1.5 right-1.5 rounded-full bg-overlay opacity-0 shadow-sm transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 has-data-popup-open:opacity-100">
          <Menu.Root>
            <Menu.Trigger
              render={<IconButton aria-label={`Options for ${name}`} />}
              onClick={selectIfUnselected}
            >
              <HugeiconsIcon icon={MoreHorizontalIcon} />
            </Menu.Trigger>
            <Menu.Content align="end">{menu}</Menu.Content>
          </Menu.Root>
        </div>
      )}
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
