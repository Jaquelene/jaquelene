import Image01Icon from "@hugeicons-pro/core-stroke-rounded/Image01Icon";
import Tick02Icon from "@hugeicons-pro/core-stroke-rounded/Tick02Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { ContextMenu } from "@jaquelene/ui/context-menu";
import { isCommandKey } from "@jaquelene/ui/keyboard";
import { ScrollArea } from "@jaquelene/ui/scroll-area";
import {
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type Ref,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import type { Asset, NamedAsset } from "#bridge/assets.ts";
import { assetUrl, getImageName } from "#renderer/assets/assets.ts";
import { type Box, findNeighbor, justify } from "#renderer/assets/justify.ts";
import { findItemId } from "#renderer/items/selectable-row.tsx";
import type { SelectOptions } from "#renderer/items/selection.ts";
import { OptionsMenu } from "#renderer/options-menu.tsx";
import { useElementWidth } from "#renderer/use-element-width.ts";

const captionHeight = 28;
const tileGap = 8;
const layout = { targetHeight: 130, maxHeight: 190, gap: tileGap, rowGap: tileGap + captionHeight };
const only: SelectOptions = { extend: false, toggle: false };

function aspectOf({ width, height }: Asset) {
  return width > 0 && height > 0 ? Math.min(3, Math.max(0.5, width / height)) : 1;
}

export function findTileButton(container: Element, assetId: string) {
  return container.querySelector<HTMLElement>(`[data-item-id="${CSS.escape(assetId)}"] > button`);
}

export interface Reveal {
  assetId: string;
}

export function useRevealAdded(beforeReveal: () => void) {
  const [reveal, setReveal] = useState<Reveal>();

  function revealAdded(added: readonly NamedAsset[]) {
    const last = added.at(-1);
    if (!last) return;
    beforeReveal();
    setReveal({ assetId: last.id });
  }

  return { reveal, revealAdded };
}

interface Props {
  images: readonly Asset[];
  reveal?: Reveal | undefined;
  selectedIds: ReadonlySet<string>;
  onSelect: (assetId: string, options: SelectOptions) => void;
  onDeselect?: () => void;
  onOpen?: (assetId: string) => void;
  renderMenu?: (image: Asset) => ReactNode;
  listRef?: Ref<HTMLDivElement>;
  tileRef?: (tile: HTMLDivElement) => () => void;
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
}: Props) {
  const container = useRef<HTMLDivElement>(null);
  const width = useElementWidth(container);
  const { boxes, height } = justify(images.map(aspectOf), { width, ...layout });
  const revealed = useRef<Reveal>(undefined);
  const hasScrolledToSelection = useRef(false);

  useLayoutEffect(() => {
    if (!reveal || reveal === revealed.current || !container.current) return;
    const button = findTileButton(container.current, reveal.assetId);
    if (!button) return;
    revealed.current = reveal;
    button.focus();
    onSelect(reveal.assetId, only);
  });

  useLayoutEffect(() => {
    if (hasScrolledToSelection.current || width === 0 || !container.current) return;
    hasScrolledToSelection.current = true;
    const [selectedId] = selectedIds;
    if (selectedId === undefined) return;
    findTileButton(container.current, selectedId)?.scrollIntoView({ block: "center" });
  });

  function handleKeyDown(event: KeyboardEvent) {
    const assetId = findItemId(event.target);
    if (assetId === undefined || event.altKey || isCommandKey(event)) return;
    if (event.key === "Enter" && onOpen) {
      event.preventDefault();
      onOpen(assetId);
      return;
    }
    const index = images.findIndex(({ id }) => id === assetId);
    const neighbor = findNeighbor(boxes, index, event.key);
    const target = neighbor === undefined ? undefined : images[neighbor];
    if (!target) return;
    event.preventDefault();
    if (container.current) findTileButton(container.current, target.id)?.focus();
    onSelect(target.id, { extend: event.shiftKey, toggle: false });
  }

  function handleClick(event: MouseEvent) {
    const { target, currentTarget } = event;
    const isBackground =
      target instanceof Node && currentTarget.contains(target) && findItemId(target) === undefined;
    if (isBackground && !event.shiftKey && !isCommandKey(event)) onDeselect?.();
  }

  return (
    <ScrollArea
      ref={listRef}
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
  image: Asset;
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
        <div className="absolute top-1.5 right-1.5 rounded-full bg-overlay opacity-0 shadow-sm transition-opacity parent-engaged:opacity-100">
          <OptionsMenu
            label={`Options for ${name}`}
            align="end"
            onOpenChange={(open) => open && selectIfUnselected()}
          >
            {menu}
          </OptionsMenu>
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
