import Delete02Icon from "@hugeicons-pro/core-stroke-rounded/Delete02Icon";
import Exchange01Icon from "@hugeicons-pro/core-stroke-rounded/Exchange01Icon";
import ImageNotFound01Icon from "@hugeicons-pro/core-stroke-rounded/ImageNotFound01Icon";
import PencilEdit02Icon from "@hugeicons-pro/core-stroke-rounded/PencilEdit02Icon";
import ViewIcon from "@hugeicons-pro/core-stroke-rounded/ViewIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import type { MarkdownLink } from "@jaquelene/markdown";
import { type Embed, embedControls, type EmbedRenderer } from "@jaquelene/markdown/editor";
import { ContextMenu } from "@jaquelene/ui/context-menu";
import { Menu } from "@jaquelene/ui/menu";
import { findFileId, getFileLink, type NamedFile } from "#bridge/files.ts";
import { getImageName } from "#bridge/images.ts";
import { filePicker } from "#renderer/files/file-picker.tsx";
import { addImageFiles, imageFiles } from "#renderer/images/images.ts";
import { Picture } from "#renderer/images/picture.tsx";
import { OptionsMenu } from "#renderer/options-menu.tsx";
import { useStore } from "#renderer/store.ts";
import { useOpenFile } from "#renderer/viewer/viewer-history.ts";

const controls = { [embedControls]: "" };

export function toImageLink({ id, name }: NamedFile): MarkdownLink {
  return { url: getFileLink(id), label: getImageName({ name }) };
}

export const imageEmbeds: EmbedRenderer = {
  recognizes: (url) => findFileId(url) !== undefined,
  render: (embed) => <ImageEmbed embed={embed} />,
  fromFiles: async (files) => (await addImageFiles(files)).map(toImageLink),
};

function ImageEmbed({ embed }: { embed: Embed }) {
  const openFile = useOpenFile();
  const images = useStore(imageFiles);
  if (!images) return null;
  const imageId = findFileId(embed.link.url);
  const image = images.find(({ id }) => id === imageId);
  const items = <ImageActions embed={embed} imageId={image?.id} />;

  return (
    <ContextMenu.Root>
      <ContextMenu.Trigger className="relative w-fit max-w-full overflow-hidden rounded-md">
        {image ? (
          <div onDoubleClick={() => openFile(image.id)}>
            <Picture image={image} label={embed.link.label} />
          </div>
        ) : (
          <div className="flex items-center gap-2 bg-fill px-3 py-2 text-muted">
            <HugeiconsIcon icon={ImageNotFound01Icon} className="size-4 shrink-0" />
            <span className="truncate">{embed.link.label || "Image"} isn’t in Images</span>
          </div>
        )}
        <div
          {...controls}
          className="absolute top-1 right-1 rounded-full bg-overlay opacity-0 shadow-sm transition-opacity parent-engaged:opacity-100 [.cm-focused_[data-selected]_&]:opacity-100"
        >
          <OptionsMenu label="Image options" align="end">
            {items}
          </OptionsMenu>
        </div>
      </ContextMenu.Trigger>
      <ContextMenu.Content>{items}</ContextMenu.Content>
    </ContextMenu.Root>
  );
}

function ImageActions({ embed, imageId }: { embed: Embed; imageId: string | undefined }) {
  const openFile = useOpenFile();
  function replace() {
    filePicker.openWithPayload({
      kind: "image",
      title: "Replace image",
      action: "Replace",
      selectedId: imageId,
      onPick: (image) => embed.replace(toImageLink(image)),
    });
  }

  return (
    <>
      {imageId !== undefined && (
        <Menu.Item onClick={() => openFile(imageId)}>
          <HugeiconsIcon icon={ViewIcon} />
          Open
        </Menu.Item>
      )}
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
