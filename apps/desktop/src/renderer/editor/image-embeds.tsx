import Delete02Icon from "@hugeicons-pro/core-stroke-rounded/Delete02Icon";
import Exchange01Icon from "@hugeicons-pro/core-stroke-rounded/Exchange01Icon";
import ImageNotFound01Icon from "@hugeicons-pro/core-stroke-rounded/ImageNotFound01Icon";
import MoreHorizontalIcon from "@hugeicons-pro/core-stroke-rounded/MoreHorizontalIcon";
import PencilEdit02Icon from "@hugeicons-pro/core-stroke-rounded/PencilEdit02Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import type { MarkdownLink } from "@jaquelene/markdown";
import { type Embed, embedControls, type EmbedRenderer } from "@jaquelene/markdown/editor";
import { ContextMenu } from "@jaquelene/ui/context-menu";
import { IconButton } from "@jaquelene/ui/icon-button";
import { Menu } from "@jaquelene/ui/menu";
import {
  type Asset,
  assetUrl,
  findAssetId,
  getAssetLink,
  type NamedAsset,
} from "#bridge/assets.ts";
import { addImageFiles, assets } from "#renderer/assets/assets.ts";
import { imagePicker } from "#renderer/assets/image-picker.tsx";
import { useStore } from "#renderer/store.ts";

const maxHeight = 480;
const controls = { [embedControls]: "" };

export function toImageLink({ id, name }: NamedAsset): MarkdownLink {
  return { url: getAssetLink(id), label: name };
}

export const imageEmbeds: EmbedRenderer = {
  recognizes: (url) => findAssetId(url) !== undefined,
  render: (embed) => <ImageEmbed embed={embed} />,
  fromFiles: async (files) => (await addImageFiles(files)).map(toImageLink),
};

function fittedWidth({ width, height }: Asset) {
  return width > 0 && height > 0 ? Math.min(width, (maxHeight * width) / height) : maxHeight;
}

function ImageEmbed({ embed }: { embed: Embed }) {
  const images = useStore(assets);
  if (!images) return null;
  const assetId = findAssetId(embed.link.url);
  const image = images.find(({ id }) => id === assetId);
  const items = <ImageActions embed={embed} assetId={image?.id} />;

  return (
    <ContextMenu.Root>
      <ContextMenu.Trigger className="group/embed relative w-fit max-w-full overflow-hidden rounded-md">
        {image ? (
          <Picture image={image} label={embed.link.label} />
        ) : (
          <div className="flex items-center gap-2 bg-fill px-3 py-2 text-muted">
            <HugeiconsIcon icon={ImageNotFound01Icon} className="size-4 shrink-0" />
            <span className="truncate">{embed.link.label || "Image"} isn’t in the library</span>
          </div>
        )}
        <div
          {...controls}
          className="absolute top-1 right-1 rounded-full bg-overlay opacity-0 shadow-sm transition-opacity group-focus-within/embed:opacity-100 group-hover/embed:opacity-100 has-data-popup-open:opacity-100 [.cm-focused_[data-selected]_&]:opacity-100"
        >
          <Menu.Root>
            <Menu.Trigger render={<IconButton aria-label="Image options" />}>
              <HugeiconsIcon icon={MoreHorizontalIcon} />
            </Menu.Trigger>
            <Menu.Content align="end">{items}</Menu.Content>
          </Menu.Root>
        </div>
      </ContextMenu.Trigger>
      <ContextMenu.Content>{items}</ContextMenu.Content>
    </ContextMenu.Root>
  );
}

function Picture({ image, label }: { image: Asset; label: string }) {
  const width = fittedWidth(image);

  return (
    <img
      src={assetUrl(image.id, width * window.devicePixelRatio)}
      alt={label}
      decoding="async"
      className="max-w-full bg-fill object-contain"
      style={{ width, aspectRatio: `${image.width} / ${image.height}` }}
    />
  );
}

function ImageActions({ embed, assetId }: { embed: Embed; assetId: string | undefined }) {
  function replace() {
    imagePicker.openWithPayload({
      title: "Replace image",
      action: "Replace",
      selectedId: assetId,
      onPick: (image) => embed.replace(toImageLink(image)),
    });
  }

  return (
    <>
      <Menu.Item onClick={replace}>
        <HugeiconsIcon icon={Exchange01Icon} />
        Replace…
      </Menu.Item>
      <Menu.Item onClick={embed.editText}>
        <HugeiconsIcon icon={PencilEdit02Icon} />
        Edit as text
      </Menu.Item>
      <Menu.Item onClick={embed.remove}>
        <HugeiconsIcon icon={Delete02Icon} />
        Remove
      </Menu.Item>
    </>
  );
}
