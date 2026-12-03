import FolderOpenIcon from "@hugeicons-pro/core-stroke-rounded/FolderOpenIcon";
import Image01Icon from "@hugeicons-pro/core-stroke-rounded/Image01Icon";
import Search01Icon from "@hugeicons-pro/core-stroke-rounded/Search01Icon";
import Tick02Icon from "@hugeicons-pro/core-stroke-rounded/Tick02Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Button } from "@jaquelene/ui/button";
import { Dialog } from "@jaquelene/ui/dialog";
import { Kbd } from "@jaquelene/ui/kbd";
import type { Shortcut } from "@jaquelene/ui/keyboard";
import { ScrollArea } from "@jaquelene/ui/scroll-area";
import {
  type DragEvent,
  type SubmitEvent,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
} from "react";
import { type Asset, assetUrl, type NamedAsset } from "#bridge/assets.ts";
import { addImageFiles, assets, importImages } from "#renderer/assets/assets.ts";
import { type Box, justify } from "#renderer/assets/justify.ts";
import { search } from "#renderer/search.ts";
import { useStore } from "#renderer/store.ts";
import { useElementWidth } from "#renderer/use-element-width.ts";

export interface ImagePickRequest {
  title: string;
  action: string;
  selectedId?: string | undefined;
  onPick: (asset: NamedAsset) => void;
}

export const imagePicker = Dialog.createHandle<ImagePickRequest>();

const pasteShortcut: Shortcut = { key: "v", command: true };
const captionHeight = 28;
const tileGap = 8;
const layout = { targetHeight: 130, maxHeight: 190, gap: tileGap, rowGap: tileGap + captionHeight };

function aspectOf({ width, height }: Asset) {
  return width > 0 && height > 0 ? Math.min(3, Math.max(0.5, width / height)) : 1;
}

function hasFiles(event: DragEvent) {
  return event.dataTransfer.types.includes("Files");
}

export function ImagePicker() {
  return (
    <Dialog.Root handle={imagePicker}>
      {({ payload: request }) =>
        request && (
          <Dialog.Content className="flex h-132 max-h-full w-170 flex-col">
            <Dialog.Title className="sr-only">{request.title}</Dialog.Title>
            <ImagePickerForm {...request} />
          </Dialog.Content>
        )
      }
    </Dialog.Root>
  );
}

function ImagePickerForm({ action, selectedId: initialId, onPick }: ImagePickRequest) {
  const images = useStore(assets) ?? [];
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState(initialId);
  const [isDragging, setIsDragging] = useState(false);
  const dragDepth = useRef(0);
  const shown = query
    ? search(
        images.map((image) => ({ label: image.name, image })),
        query,
      ).map(({ image }) => image)
    : images;

  function pick(assetId: string) {
    const asset = images.find(({ id }) => id === assetId);
    if (asset) onPick(asset);
    imagePicker.close();
  }

  function select(added: readonly NamedAsset[]) {
    const last = added.at(-1);
    if (!last) return;
    setQuery("");
    setSelectedId(last.id);
  }

  const pasteImages = useEffectEvent((event: ClipboardEvent) => {
    const files = Array.from(event.clipboardData?.files ?? []);
    if (files.length === 0) return;
    event.preventDefault();
    void addImageFiles(files).then(select);
  });

  useEffect(() => {
    window.addEventListener("paste", pasteImages);
    return () => window.removeEventListener("paste", pasteImages);
  }, []);

  function submit(event: SubmitEvent) {
    event.preventDefault();
    if (selectedId) pick(selectedId);
  }

  return (
    <form
      className="relative flex min-h-0 flex-1 flex-col"
      onSubmit={submit}
      onDragEnter={(event) => {
        if (!hasFiles(event)) return;
        event.preventDefault();
        dragDepth.current += 1;
        setIsDragging(true);
      }}
      onDragOver={(event) => {
        if (hasFiles(event)) event.preventDefault();
      }}
      onDragLeave={(event) => {
        if (!hasFiles(event)) return;
        dragDepth.current -= 1;
        if (dragDepth.current === 0) setIsDragging(false);
      }}
      onDrop={(event) => {
        if (!hasFiles(event)) return;
        event.preventDefault();
        dragDepth.current = 0;
        setIsDragging(false);
        void addImageFiles(Array.from(event.dataTransfer.files)).then(select);
      }}
    >
      {images.length > 0 && (
        <Dialog.Field className="flex shrink-0 items-center gap-3 border-b border-line">
          <HugeiconsIcon icon={Search01Icon} className="size-4.5 shrink-0 text-muted" />
          <Dialog.Input
            aria-label="Search images"
            placeholder="Search images"
            value={query}
            onValueChange={setQuery}
          />
        </Dialog.Field>
      )}
      {shown.length > 0 ? (
        <ImageGrid images={shown} selectedId={selectedId} onSelect={setSelectedId} onPick={pick} />
      ) : (
        <p className="grid flex-1 place-content-center text-muted">
          {images.length > 0 ? "No images match that search" : "No images yet"}
        </p>
      )}
      <footer className="flex shrink-0 items-center gap-2 border-t border-line p-3">
        <Button type="button" onClick={() => void importImages().then(select)}>
          <HugeiconsIcon icon={FolderOpenIcon} />
          Import from computer…
        </Button>
        <p className="mr-auto flex items-center gap-1.5 text-muted">
          or paste <Kbd shortcut={pasteShortcut} /> or drop an image
        </p>
        <Dialog.Close render={<Button type="button" variant="ghost" />}>Cancel</Dialog.Close>
        <Button type="submit" variant="accent" disabled={selectedId === undefined}>
          {action}
        </Button>
      </footer>
      {isDragging && (
        <div className="pointer-events-none absolute inset-0 grid place-content-center bg-overlay/90 text-base text-foreground ring-2 ring-accent ring-inset">
          Drop to add
        </div>
      )}
    </form>
  );
}

interface ImageGridProps {
  images: readonly Asset[];
  selectedId: string | undefined;
  onSelect: (assetId: string) => void;
  onPick: (assetId: string) => void;
}

function ImageGrid({ images, selectedId, onSelect, onPick }: ImageGridProps) {
  const container = useRef<HTMLDivElement>(null);
  const width = useElementWidth(container);
  const { boxes, height } = justify(images.map(aspectOf), { width, ...layout });

  return (
    <ScrollArea className="min-h-0 flex-1" contentClassName="p-3">
      <div ref={container} className="relative" style={{ height: height + captionHeight }}>
        {images.map((image, index) => {
          const box = boxes[index];
          return (
            box && (
              <ImageTile
                key={image.id}
                image={image}
                box={box}
                isSelected={image.id === selectedId}
                onSelect={() => onSelect(image.id)}
                onPick={() => onPick(image.id)}
              />
            )
          );
        })}
      </div>
    </ScrollArea>
  );
}

interface ImageTileProps {
  image: Asset;
  box: Box;
  isSelected: boolean;
  onSelect: () => void;
  onPick: () => void;
}

function ImageTile({ image, box, isSelected, onSelect, onPick }: ImageTileProps) {
  const name = image.name || "Untitled image";
  const pixels = Math.max(box.width, box.height) * window.devicePixelRatio;

  return (
    <button
      type="button"
      aria-pressed={isSelected}
      title={name}
      className="group absolute flex flex-col text-left outline-none"
      style={{ left: box.left, top: box.top, width: box.width }}
      onClick={onSelect}
      onDoubleClick={onPick}
    >
      <span
        className="relative block overflow-hidden rounded-md bg-fill outline-2 outline-offset-2 outline-transparent group-hover:outline-muted group-focus-visible:outline-muted group-aria-pressed:outline-accent"
        style={{ height: box.height }}
      >
        <img
          src={assetUrl(image.id, pixels)}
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
        className="flex min-w-0 items-center gap-1.5 px-1 text-muted group-aria-pressed:text-foreground"
        style={{ height: captionHeight }}
      >
        <HugeiconsIcon icon={Image01Icon} className="size-3.5 shrink-0" />
        <span className="truncate">{name}</span>
      </span>
    </button>
  );
}
