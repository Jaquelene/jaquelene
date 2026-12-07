import Download04Icon from "@hugeicons-pro/core-stroke-rounded/Download04Icon";
import type { MarkdownLink } from "@jaquelene/markdown";
import { toasts } from "@jaquelene/ui/toast";
import { type SyntheticEvent, useState } from "react";
import { findEmbeddedFileIds, findFileId } from "#bridge/files.ts";
import { getImageName, type ImageFile } from "#bridge/images.ts";
import type { ReplyStep, ToolStep } from "#bridge/steps.ts";
import { callBackend } from "#renderer/backend/client.ts";
import { ActionButton, CopyButton } from "#renderer/chats/message/action-button.tsx";
import { BouncingDots, dotTile } from "#renderer/images/bouncing-dots.tsx";
import { imageFiles, imageUrl } from "#renderer/images/images.ts";
import { pictureSize } from "#renderer/images/picture.tsx";
import { useStoreSelection } from "#renderer/store.ts";
import { useOpenFile } from "#renderer/viewer/viewer-history.ts";

type ImageStep = Extract<ToolStep, { _tag: "GenerateImage" }>;

const placeholderSize = pictureSize({ width: 320, height: 320 });

function isImageStep(step: ReplyStep): step is ImageStep {
  return step._tag === "GenerateImage";
}

function reveal({ currentTarget }: SyntheticEvent<HTMLImageElement>) {
  currentTarget.decode().then(
    () => {
      currentTarget.dataset["loaded"] = "";
    },
    () => undefined,
  );
}

export function findMadeImageIds(steps: readonly ReplyStep[]) {
  return steps.filter(isImageStep).flatMap(({ id }) => (id ? [id] : []));
}

function isAwaited(step: ImageStep, embedded: readonly string[]) {
  if (step.status === "running") return true;
  return step.status === "done" && step.id !== undefined && !embedded.includes(step.id);
}

export function ImagePlaceholders({ steps, text }: { steps: readonly ReplyStep[]; text: string }) {
  const embedded = findEmbeddedFileIds(text);
  return steps
    .filter(isImageStep)
    .filter((step) => isAwaited(step, embedded))
    .map((step) => (
      <div
        key={step.callId}
        role="img"
        aria-label={`Making “${step.name}”`}
        className="relative max-w-full overflow-hidden rounded-md"
        style={placeholderSize}
      >
        <BouncingDots className="absolute inset-0 size-full" />
      </div>
    ));
}

export function renderChatImage(link: MarkdownLink, newImageIds: readonly string[]) {
  const id = findFileId(link.url);
  return id && <ChatImage id={id} label={link.label} isNew={newImageIds.includes(id)} />;
}

interface ChatImageProps {
  id: string;
  label: string;
  isNew: boolean;
}

function ChatImage({ id, label, isNew }: ChatImageProps) {
  const image = useStoreSelection(
    imageFiles,
    (list) => list && (list.find((known) => known.id === id) ?? null),
  );
  const openFile = useOpenFile();
  const [showsDots, setShowsDots] = useState(isNew);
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
        {showsDots ? (
          <BouncingDots className="absolute inset-0 size-full transition-opacity duration-900 group-has-data-loaded/frame:opacity-0" />
        ) : (
          <span className="absolute inset-0 bg-fill group-has-data-loaded/frame:hidden" />
        )}
        <img
          src={imageUrl(image.id, size.width)}
          alt={label}
          decoding="async"
          onLoad={reveal}
          onAnimationEnd={() => setShowsDots(false)}
          className={`absolute inset-0 size-full object-contain opacity-0 data-loaded:opacity-100 ${showsDots ? "data-loaded:dot-reveal" : "transition-opacity"}`}
          style={showsDots ? dotTile : undefined}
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
