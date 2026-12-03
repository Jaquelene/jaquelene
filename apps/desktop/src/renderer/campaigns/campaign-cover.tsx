import CompassIcon from "@hugeicons-pro/core-stroke-rounded/CompassIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { assetUrl } from "#bridge/assets.ts";

const sizes = {
  small: { className: "size-5 rounded [&_svg]:size-3", pixels: 20 },
  medium: { className: "size-16 rounded-xl [&_svg]:size-6", pixels: 64 },
  large: { className: "size-20 rounded-3xl [&_svg]:size-8", pixels: 80 },
};

interface Props {
  assetId: string | undefined;
  size: keyof typeof sizes;
}

export function CampaignCover({ assetId, size }: Props) {
  const { className, pixels } = sizes[size];

  return (
    <div
      className={`grid shrink-0 place-items-center overflow-hidden bg-linear-to-br from-accent/50 to-control text-foreground ${className}`}
    >
      {assetId ? (
        <img
          src={assetUrl(assetId, pixels * window.devicePixelRatio)}
          alt=""
          decoding="async"
          className="size-full object-cover"
        />
      ) : (
        <HugeiconsIcon icon={CompassIcon} />
      )}
    </div>
  );
}
