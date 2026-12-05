import Delete02Icon from "@hugeicons-pro/core-stroke-rounded/Delete02Icon";
import FolderOpenIcon from "@hugeicons-pro/core-stroke-rounded/FolderOpenIcon";
import Image01Icon from "@hugeicons-pro/core-stroke-rounded/Image01Icon";
import Search01Icon from "@hugeicons-pro/core-stroke-rounded/Search01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Button } from "@jaquelene/ui/button";
import { Dialog } from "@jaquelene/ui/dialog";
import { Kbd } from "@jaquelene/ui/kbd";
import type { Shortcut } from "@jaquelene/ui/keyboard";
import { type SubmitEvent, useState } from "react";
import { type NamedAsset, searchImages } from "#bridge/assets.ts";
import { assets, importImages } from "#renderer/assets/assets.ts";
import { ImageGrid, useRevealAdded } from "#renderer/assets/image-grid.tsx";
import { useImageDrop } from "#renderer/assets/use-image-drop.tsx";
import { EmptyState } from "#renderer/empty-state.tsx";
import { useStore } from "#renderer/store.ts";

export interface ImagePickRequest {
  title: string;
  action: string;
  selectedId?: string | undefined;
  onPick: (asset: NamedAsset) => void;
  onRemove?: (() => void) | undefined;
}

export const imagePicker = Dialog.createHandle<ImagePickRequest>();

const pasteShortcut: Shortcut = { key: "v", command: true };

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

function PasteHint() {
  return (
    <p className="inline-flex shrink-0 items-center gap-1.5 text-muted">
      Paste <Kbd shortcut={pasteShortcut} /> or drop an image
    </p>
  );
}

function ImagePickerForm({ action, selectedId: initialId, onPick, onRemove }: ImagePickRequest) {
  const images = useStore(assets) ?? [];
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState(initialId);
  const { reveal, revealAdded } = useRevealAdded(() => setQuery(""));
  const shown = searchImages(images, query);

  function pick(assetId: string) {
    const asset = images.find(({ id }) => id === assetId);
    if (asset) onPick(asset);
    imagePicker.close();
  }

  const { dropProps, overlay } = useImageDrop(revealAdded, { pastesAnywhere: true });

  function submit(event: SubmitEvent) {
    event.preventDefault();
    if (selectedId) pick(selectedId);
  }

  const importButton = (
    <Button type="button" onClick={() => void importImages().then(revealAdded)}>
      <HugeiconsIcon icon={FolderOpenIcon} />
      Import…
    </Button>
  );

  return (
    <form className="relative flex min-h-0 flex-1 flex-col" onSubmit={submit} {...dropProps}>
      {images.length > 0 && (
        <Dialog.Field className="flex shrink-0 items-center gap-3 border-b border-line">
          <HugeiconsIcon icon={Search01Icon} className="size-4.5 shrink-0 text-muted" />
          <Dialog.Input
            aria-label="Search images"
            placeholder="Search images"
            value={query}
            onValueChange={setQuery}
          />
          <PasteHint />
          {importButton}
        </Dialog.Field>
      )}
      {shown.length > 0 ? (
        <ImageGrid
          tileSize="small"
          images={shown}
          reveal={reveal}
          selectedIds={new Set(selectedId === undefined ? [] : [selectedId])}
          onSelect={setSelectedId}
          onOpen={pick}
        />
      ) : images.length > 0 ? (
        <EmptyState icon={Search01Icon} title="No images match" hint="Try another search." />
      ) : (
        <EmptyState icon={Image01Icon} title="No images yet" hint={<PasteHint />}>
          {importButton}
        </EmptyState>
      )}
      <footer className="flex shrink-0 items-center justify-end gap-2 border-t border-line p-3">
        {onRemove && (
          <Dialog.Close
            render={<Button type="button" variant="ghost" className="mr-auto" />}
            onClick={onRemove}
          >
            <HugeiconsIcon icon={Delete02Icon} />
            Remove
          </Dialog.Close>
        )}
        <Dialog.Close render={<Button type="button" variant="ghost" />}>Cancel</Dialog.Close>
        <Button type="submit" disabled={selectedId === undefined}>
          {action}
        </Button>
      </footer>
      {overlay}
    </form>
  );
}
