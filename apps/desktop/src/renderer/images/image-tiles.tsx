import Cancel01Icon from "@hugeicons-pro/core-stroke-rounded/Cancel01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { TooltipButton } from "@jaquelene/ui/tooltip-button";
import { useNavigate } from "@tanstack/react-router";
import { imageLabel } from "#bridge/chats.ts";
import { getImageName } from "#bridge/images.ts";
import { imageFiles, imageUrl } from "#renderer/images/images.ts";
import { useStore } from "#renderer/store.ts";
import { fileLink } from "#renderer/viewer/viewer-history.ts";

const tileSize = 64;

interface Props {
  imageIds: readonly string[];
  label: string;
  isNumbered?: boolean;
  onRemove?: (imageId: string) => void;
  className?: string;
}

export function ImageTiles(props: Props) {
  return props.imageIds.length > 0 && <Tiles {...props} />;
}

function Tiles({ imageIds, label, isNumbered = false, onRemove, className = "" }: Props) {
  const navigate = useNavigate();
  const images = useStore(imageFiles);
  const shown = imageIds.flatMap((imageId) => images?.find(({ id }) => id === imageId) ?? []);
  if (shown.length === 0) return null;

  return (
    <ul aria-label={label} className={`flex flex-wrap gap-2 ${className}`}>
      {shown.map((image) => {
        const name = `“${getImageName(image)}”`;
        const badge = isNumbered ? imageLabel(imageIds.indexOf(image.id)) : null;
        return (
          <li key={image.id} className="relative size-16">
            <button
              type="button"
              aria-label={`Open ${badge ? `${badge}, ${name}` : name}`}
              className="block size-full cursor-zoom-in overflow-hidden rounded-md bg-fill"
              onClick={() => void navigate(fileLink(image.id))}
            >
              <img
                src={imageUrl(image.id, tileSize)}
                alt=""
                decoding="async"
                className="size-full object-cover"
              />
            </button>
            {badge && (
              <span className="pointer-events-none absolute bottom-1 left-1 rounded surface-raised px-1 text-xs">
                {badge}
              </span>
            )}
            {onRemove && (
              <TooltipButton
                label={`Remove ${badge ?? name}`}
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
