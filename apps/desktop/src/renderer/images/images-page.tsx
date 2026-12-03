import Delete02Icon from "@hugeicons-pro/core-stroke-rounded/Delete02Icon";
import PencilEdit02Icon from "@hugeicons-pro/core-stroke-rounded/PencilEdit02Icon";
import Search01Icon from "@hugeicons-pro/core-stroke-rounded/Search01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Menu } from "@jaquelene/ui/menu";
import { useSearch } from "@tanstack/react-router";
import { type KeyboardEvent, useState } from "react";
import type { Asset, NamedAsset } from "#bridge/assets.ts";
import { assets, assetUsage, getImageName, searchImages } from "#renderer/assets/assets.ts";
import { ImageGrid } from "#renderer/assets/image-grid.tsx";
import { imageViewer } from "#renderer/assets/image-viewer.tsx";
import { useImageDrop } from "#renderer/assets/use-image-drop.tsx";
import { deleteImagesPrompt } from "#renderer/images/delete-images-dialog.tsx";
import { filterImages, findImageFilter } from "#renderer/images/image-filters.ts";
import { renameImageDialog } from "#renderer/images/rename-image-dialog.tsx";
import { useStore } from "#renderer/store.ts";

function promptDelete(image: Asset) {
  deleteImagesPrompt.open([{ id: image.id, name: getImageName(image) }]);
}

function ImageActions({ image }: { image: Asset }) {
  return (
    <>
      <Menu.Item onClick={() => renameImageDialog.openWithPayload(image)}>
        <HugeiconsIcon icon={PencilEdit02Icon} />
        Rename…
      </Menu.Item>
      <Menu.Item onClick={() => promptDelete(image)}>
        <HugeiconsIcon icon={Delete02Icon} />
        Delete…
      </Menu.Item>
    </>
  );
}

export function ImagesPage() {
  const filter = findImageFilter(useSearch({ from: "/images", select: ({ show }) => show }));
  const images = useStore(assets) ?? [];
  const usage = useStore(assetUsage);
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string>();
  const { dropProps, overlay } = useImageDrop((added: readonly NamedAsset[]) => {
    setQuery("");
    setSelectedId(added.at(-1)?.id);
  });
  const isLoading = filter.show !== undefined && !usage;
  const shown = isLoading ? [] : searchImages(filterImages(images, usage ?? {}, filter), query);
  const selected = shown.find(({ id }) => id === selectedId);

  function open(assetId: string) {
    const image = images.find(({ id }) => id === assetId);
    if (image) imageViewer.openWithPayload(image);
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (!selected || (event.key !== "Backspace" && event.key !== "Delete")) return;
    if (event.target instanceof HTMLInputElement) return;
    event.preventDefault();
    promptDelete(selected);
  }

  return (
    <div className="relative flex h-full flex-col" onKeyDown={handleKeyDown} {...dropProps}>
      {images.length > 0 && (
        <label className="flex h-10 shrink-0 items-center gap-3 border-b border-line px-3.5">
          <HugeiconsIcon icon={Search01Icon} className="size-4.5 shrink-0 text-muted" />
          <input
            type="search"
            aria-label="Search images"
            placeholder="Search images"
            className="min-w-0 flex-1 appearance-none bg-transparent outline-none placeholder:text-placeholder"
            value={query}
            onChange={(event) => setQuery(event.currentTarget.value)}
          />
        </label>
      )}
      {shown.length > 0 ? (
        <ImageGrid
          images={shown}
          selectedId={selectedId}
          onSelect={setSelectedId}
          onOpen={open}
          renderMenu={(image) => <ImageActions image={image} />}
        />
      ) : (
        !isLoading && (
          <p className="grid flex-1 place-content-center text-muted">
            {query ? "No images match that search" : filter.emptyLabel}
          </p>
        )
      )}
      {overlay}
    </div>
  );
}
