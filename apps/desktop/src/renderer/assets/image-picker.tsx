import FolderOpenIcon from "@hugeicons-pro/core-stroke-rounded/FolderOpenIcon";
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
import { useStore } from "#renderer/store.ts";

export interface ImagePickRequest {
  title: string;
  action: string;
  selectedId?: string | undefined;
  onPick: (asset: NamedAsset) => void;
  remove?: { label: string; run: () => void } | undefined;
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

function ImagePickerForm({ action, selectedId: initialId, onPick, remove }: ImagePickRequest) {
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
      ) : (
        <p className="grid flex-1 place-content-center text-muted">
          {images.length > 0 ? "No images match that search" : "No images yet"}
        </p>
      )}
      <footer className="flex shrink-0 items-center gap-2 border-t border-line p-3">
        <Button type="button" onClick={() => void importImages().then(revealAdded)}>
          <HugeiconsIcon icon={FolderOpenIcon} />
          Import from computer…
        </Button>
        <p className="mr-auto flex items-center gap-1.5 text-muted">
          or paste <Kbd shortcut={pasteShortcut} /> or drop an image
        </p>
        {remove && (
          <Dialog.Close render={<Button type="button" variant="ghost" />} onClick={remove.run}>
            {remove.label}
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
