import Cancel01Icon from "@hugeicons-pro/core-stroke-rounded/Cancel01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { TooltipButton } from "@jaquelene/ui/tooltip-button";
import { imageLabel } from "#bridge/chats.ts";
import { assets, assetUrl, getImageName } from "#renderer/assets/assets.ts";
import { imageViewer } from "#renderer/assets/image-viewer.tsx";
import { useStore } from "#renderer/store.ts";

const tileSize = 64;

interface Props {
  imageIds: readonly string[];
  onRemove?: (assetId: string) => void;
  className?: string;
}

export function AttachedImages(props: Props) {
  return props.imageIds.length > 0 && <ImageTiles {...props} />;
}

function ImageTiles({ imageIds, onRemove, className = "" }: Props) {
  const images = useStore(assets);
  const shown = imageIds.flatMap((assetId) => images?.find(({ id }) => id === assetId) ?? []);
  if (shown.length === 0) return null;

  return (
    <ul aria-label="Attached images" className={`flex flex-wrap gap-2 ${className}`}>
      {shown.map((image) => {
        const label = imageLabel(imageIds.indexOf(image.id));
        return (
          <li key={image.id} className="relative size-16">
            <button
              type="button"
              aria-label={`Open ${label}, “${getImageName(image)}”`}
              className="block size-full cursor-zoom-in overflow-hidden rounded-md bg-fill"
              onClick={() => imageViewer.openWithPayload(image)}
            >
              <img
                src={assetUrl(image.id, tileSize)}
                alt=""
                decoding="async"
                className="size-full object-cover"
              />
            </button>
            <span className="pointer-events-none absolute bottom-1 left-1 rounded surface-raised px-1 text-xs">
              {label}
            </span>
            {onRemove && (
              <TooltipButton
                label={`Remove ${label}`}
                className="absolute -top-1.5 -right-1.5 size-5 rounded-full surface-raised [&_svg]:size-3"
                onClick={() => onRemove(image.id)}
              >
                <HugeiconsIcon icon={Cancel01Icon} />
              </TooltipButton>
            )}
          </li>
        );
      })}
    </ul>
  );
}
