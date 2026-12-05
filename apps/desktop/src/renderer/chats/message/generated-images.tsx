import Download04Icon from "@hugeicons-pro/core-stroke-rounded/Download04Icon";
import { toasts } from "@jaquelene/ui/toast";
import { type SyntheticEvent, useState } from "react";
import type { Asset } from "#bridge/assets.ts";
import type { ReplyStep, ToolStep } from "#bridge/steps.ts";
import { assets, assetUrl } from "#renderer/assets/assets.ts";
import { BouncingDots, dotTile } from "#renderer/assets/bouncing-dots.tsx";
import { ImageTiles } from "#renderer/assets/image-tiles.tsx";
import { imageViewer } from "#renderer/assets/image-viewer.tsx";
import { pictureSize } from "#renderer/assets/picture.tsx";
import { callBackend } from "#renderer/backend/client.ts";
import { ActionButton, CopyButton } from "#renderer/chats/message/action-button.tsx";
import { useStore } from "#renderer/store.ts";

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

interface ShownImage {
  step: ImageStep;
  image: Asset | null;
}

interface Props {
  steps: readonly ReplyStep[];
  isStreaming: boolean;
}

export function GeneratedImages({ steps, isStreaming }: Props) {
  const images = useStore(assets);
  const shown = steps.filter(isImageStep).flatMap((step): ShownImage[] => {
    const image = images?.find(({ id }) => id === step.assetId);
    if (image) return [{ step, image }];
    return isStreaming && step.status !== "failed" ? [{ step, image: null }] : [];
  });
  if (shown.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-2">
      {shown.map(({ step, image }) => (
        <GeneratedImage key={step.callId} step={step} image={image} />
      ))}
    </div>
  );
}

function GeneratedImage({ step, image }: ShownImage) {
  const [showsDots, setShowsDots] = useState(image === null);
  const size = image ? pictureSize(image) : placeholderSize;

  return (
    <div className="flex max-w-full flex-col gap-1">
      <ImageTiles imageIds={step.references ?? []} label="Reference images" className="mb-1" />
      <button
        type="button"
        aria-label={image ? `Open “${step.name}”` : `Making “${step.name}”`}
        disabled={!image}
        onClick={() => image && imageViewer.openWithPayload(image)}
        className="group/frame relative max-w-full overflow-hidden rounded-md enabled:cursor-zoom-in"
        style={size}
      >
        {showsDots ? (
          <BouncingDots className="absolute inset-0 size-full transition-opacity duration-900 group-has-data-loaded/frame:opacity-0" />
        ) : (
          <div className="absolute inset-0 bg-fill group-has-data-loaded/frame:hidden" />
        )}
        {image && (
          <img
            src={assetUrl(image.id, size.width)}
            alt={step.name}
            decoding="async"
            onLoad={reveal}
            onAnimationEnd={() => setShowsDots(false)}
            className={`absolute inset-0 size-full object-contain opacity-0 data-loaded:opacity-100 ${showsDots ? "data-loaded:dot-reveal" : "transition-opacity"}`}
            style={showsDots ? dotTile : undefined}
          />
        )}
      </button>
      {image && <ImageActions image={image} />}
    </div>
  );
}

function ImageActions({ image }: { image: Asset }) {
  function save() {
    callBackend((backend) => backend.SaveAsset({ id: image.id, name: image.name })).catch(() =>
      toasts.add({ title: "Couldn’t save the image" }),
    );
  }

  return (
    <div role="group" aria-label="Image actions" className="-ml-1 flex gap-1 text-muted">
      <ActionButton label="Save…" icon={Download04Icon} onClick={save} />
      <CopyButton
        copy={() => callBackend((backend) => backend.CopyAsset({ id: image.id }))}
        failure="Couldn’t copy the image"
      />
    </div>
  );
}
