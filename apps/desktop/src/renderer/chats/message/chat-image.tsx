import Download04Icon from "@hugeicons-pro/core-stroke-rounded/Download04Icon";
import type { MarkdownLink } from "@jaquelene/markdown";
import { toasts } from "@jaquelene/ui/toast";
import type { SyntheticEvent } from "react";
import { findFileId } from "#bridge/files.ts";
import { getImageName, type ImageFile } from "#bridge/images.ts";
import { callBackend } from "#renderer/backend/client.ts";
import { ActionButton, CopyButton } from "#renderer/chats/message/action-button.tsx";
import { imageFiles, imageUrl } from "#renderer/images/images.ts";
import { pictureSize } from "#renderer/images/picture.tsx";
import { useStoreSelection } from "#renderer/store.ts";
import { useOpenFile } from "#renderer/viewer/viewer-history.ts";

function reveal({ currentTarget }: SyntheticEvent<HTMLImageElement>) {
  currentTarget.decode().then(
    () => {
      currentTarget.dataset["loaded"] = "";
    },
    () => undefined,
  );
}

export function renderChatImage(link: MarkdownLink) {
  const id = findFileId(link.url);
  return id && <ChatImage id={id} label={link.label} />;
}

function ChatImage({ id, label }: { id: string; label: string }) {
  const image = useStoreSelection(
    imageFiles,
    (list) => list && (list.find((known) => known.id === id) ?? null),
  );
  const openFile = useOpenFile();
  if (image === undefined) return null;
  if (image === null) return label;
  const size = pictureSize(image);

  return (
    <span className="my-1 flex max-w-full flex-col gap-1">
      <button
        type="button"
        aria-label={`Open “${label || getImageName(image)}”`}
        onClick={() => openFile(image.id)}
        className="group/frame relative max-w-full cursor-zoom-in overflow-hidden rounded-md"
        style={size}
      >
        <span className="absolute inset-0 bg-fill group-has-data-loaded/frame:hidden" />
        <img
          src={imageUrl(image.id, size.width)}
          alt={label}
          decoding="async"
          onLoad={reveal}
          className="absolute inset-0 size-full object-contain opacity-0 transition-opacity data-loaded:opacity-100"
        />
      </button>
      <ImageActions image={image} />
    </span>
  );
}

function ImageActions({ image }: { image: ImageFile }) {
  function save() {
    callBackend((backend) => backend.ExportImage({ id: image.id, name: image.name })).catch(() =>
      toasts.add({ title: "Couldn’t save the image" }),
    );
  }

  return (
    <span role="group" aria-label="Image actions" className="-ml-1 flex gap-1 text-muted">
      <ActionButton label="Save…" icon={Download04Icon} onClick={save} />
      <CopyButton
        copy={() => callBackend((backend) => backend.CopyImage({ id: image.id }))}
        failure="Couldn’t copy the image"
      />
    </span>
  );
}
