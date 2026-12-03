import type { Asset } from "#bridge/assets.ts";
import { assetUrl } from "#renderer/assets/assets.ts";

const maxHeight = 480;

export function pictureSize({ width, height }: Pick<Asset, "width" | "height">) {
  const isKnown = width > 0 && height > 0;
  return {
    width: isKnown ? Math.min(width, (maxHeight * width) / height) : maxHeight,
    aspectRatio: isKnown ? `${width} / ${height}` : "1 / 1",
  };
}

export function Picture({ image, label }: { image: Asset; label: string }) {
  const size = pictureSize(image);

  return (
    <img
      src={assetUrl(image.id, size.width)}
      alt={label}
      decoding="async"
      className="max-w-full bg-fill object-contain"
      style={size}
    />
  );
}
