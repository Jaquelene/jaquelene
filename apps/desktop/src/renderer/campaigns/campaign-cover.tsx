import CompassIcon from "@hugeicons-pro/core-stroke-rounded/CompassIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { assetUrl } from "#renderer/assets/assets.ts";

const sizes = {
  small: { className: "size-5 rounded", pixels: 20, icon: 12 },
  large: { className: "size-20 rounded-3xl", pixels: 80, icon: 32 },
  fill: { className: "absolute inset-0", pixels: 360, icon: 32 },
};

interface Props {
  assetId: string | undefined;
  size: keyof typeof sizes;
}

export function CampaignCover({ assetId, size }: Props) {
  const { className, pixels, icon } = sizes[size];

  return (
    <div
      className={`grid shrink-0 place-items-center overflow-hidden bg-linear-to-br from-accent/50 to-control text-foreground ${className}`}
    >
      {assetId ? (
        <img
          src={assetUrl(assetId, pixels)}
          alt=""
          decoding="async"
          className="size-full object-cover"
        />
      ) : (
        <HugeiconsIcon icon={CompassIcon} style={{ width: icon, height: icon }} />
      )}
    </div>
  );
}
