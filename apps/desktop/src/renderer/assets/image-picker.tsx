import AiImageIcon from "@hugeicons-pro/core-stroke-rounded/AiImageIcon";
import ArrowDown01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowDown01Icon";
import ClipboardPasteIcon from "@hugeicons-pro/core-stroke-rounded/ClipboardPasteIcon";
import Delete02Icon from "@hugeicons-pro/core-stroke-rounded/Delete02Icon";
import FolderOpenIcon from "@hugeicons-pro/core-stroke-rounded/FolderOpenIcon";
import Image01Icon from "@hugeicons-pro/core-stroke-rounded/Image01Icon";
import ImageAdd02Icon from "@hugeicons-pro/core-stroke-rounded/ImageAdd02Icon";
import Search01Icon from "@hugeicons-pro/core-stroke-rounded/Search01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Button } from "@jaquelene/ui/button";
import { Dialog } from "@jaquelene/ui/dialog";
import { Kbd } from "@jaquelene/ui/kbd";
import type { Shortcut } from "@jaquelene/ui/keyboard";
import { Menu } from "@jaquelene/ui/menu";
import { type SubmitEvent, useState } from "react";
import { type ImageRequest, type NamedAsset, searchImages } from "#bridge/assets.ts";
import { addClipboardImages, assets, importImages } from "#renderer/assets/assets.ts";
import { GenerateView } from "#renderer/assets/generate-view.tsx";
import { ImageGrid, useRevealAdded } from "#renderer/assets/image-grid.tsx";
import {
  generateImage,
  imageJobs,
  noImageJobs,
  useImageMade,
} from "#renderer/assets/image-jobs.ts";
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
          <Dialog.Content className="flex h-[85vh] w-[85vw] flex-col">
            <Dialog.Title className="sr-only">{request.title}</Dialog.Title>
            <ImagePickerForm {...request} />
          </Dialog.Content>
        )
      }
    </Dialog.Root>
  );
}

interface AddMenuProps {
  onAdd: (added: readonly NamedAsset[]) => void;
  onGenerate: () => void;
}

function AddMenu({ onAdd, onGenerate }: AddMenuProps) {
  return (
    <Menu.Root>
      <Menu.Trigger render={<Button type="button" />}>
        <HugeiconsIcon icon={ImageAdd02Icon} />
        Add
        <HugeiconsIcon icon={ArrowDown01Icon} />
      </Menu.Trigger>
      <Menu.Content align="end">
        <Menu.Item onClick={() => void importImages().then(onAdd)}>
          <HugeiconsIcon icon={FolderOpenIcon} />
          Import from computer…
        </Menu.Item>
        <Menu.Item onClick={() => void addClipboardImages().then(onAdd)}>
          <HugeiconsIcon icon={ClipboardPasteIcon} />
          Paste
          <Kbd shortcut={pasteShortcut} className="ml-auto" />
        </Menu.Item>
        <Menu.Separator />
        <Menu.Item onClick={onGenerate}>
          <HugeiconsIcon icon={AiImageIcon} />
          Generate…
        </Menu.Item>
      </Menu.Content>
    </Menu.Root>
  );
}

function ImagePickerForm({ action, selectedId: initialId, onPick, onRemove }: ImagePickRequest) {
  const images = useStore(assets) ?? [];
  const jobs = useStore(imageJobs) ?? noImageJobs;
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState(initialId);
  const [isGenerating, setIsGenerating] = useState(false);
  const { reveal, revealAdded } = useRevealAdded(() => setQuery(""));
  const shown = searchImages(images, query);
  const shownJobs = query ? noImageJobs : jobs;
  useImageMade((image) => revealAdded([image]));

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

  function generate(request: ImageRequest) {
    setIsGenerating(false);
    void generateImage(request);
  }

  if (isGenerating) {
    return (
      <GenerateView
        references={selectedId === undefined ? [] : [selectedId]}
        onBack={() => setIsGenerating(false)}
        onGenerate={generate}
      />
    );
  }

  return (
    <form className="relative flex min-h-0 flex-1 flex-col" onSubmit={submit} {...dropProps}>
      {(images.length > 0 || jobs.length > 0) && (
        <Dialog.Field className="flex shrink-0 items-center gap-3 border-b border-line">
          <HugeiconsIcon icon={Search01Icon} className="size-4.5 shrink-0 text-muted" />
          <Dialog.Input
            aria-label="Search images"
            placeholder="Search images"
            value={query}
            onValueChange={setQuery}
          />
          <AddMenu onAdd={revealAdded} onGenerate={() => setIsGenerating(true)} />
        </Dialog.Field>
      )}
      {shown.length > 0 || shownJobs.length > 0 ? (
        <ImageGrid
          tileSize="large"
          images={shown}
          jobs={shownJobs}
          reveal={reveal}
          selectedIds={new Set(selectedId === undefined ? [] : [selectedId])}
          onSelect={setSelectedId}
          onOpen={pick}
        />
      ) : images.length > 0 ? (
        <EmptyState icon={Search01Icon} title="No images match" hint="Try another search." />
      ) : (
        <EmptyState
          icon={Image01Icon}
          title="No images yet"
          hint={
            <p className="inline-flex items-center gap-1.5">
              Paste <Kbd shortcut={pasteShortcut} /> or drop one here
            </p>
          }
        >
          <div className="flex gap-2">
            <Button type="button" onClick={() => void importImages().then(revealAdded)}>
              <HugeiconsIcon icon={FolderOpenIcon} />
              Import…
            </Button>
            <Button type="button" onClick={() => setIsGenerating(true)}>
              <HugeiconsIcon icon={AiImageIcon} />
              Generate…
            </Button>
          </div>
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
