import type { Asset } from "#bridge/assets.ts";
import { assetUrl } from "#renderer/assets/assets.ts";

const maxHeight = 480;

function fittedWidth({ width, height }: Asset) {
  return width > 0 && height > 0 ? Math.min(width, (maxHeight * width) / height) : maxHeight;
}

export function Picture({ image, label }: { image: Asset; label: string }) {
  const width = fittedWidth(image);

  return (
    <img
      src={assetUrl(image.id, width)}
      alt={label}
      decoding="async"
      className="max-w-full bg-fill object-contain"
      style={{ width, aspectRatio: `${image.width} / ${image.height}` }}
    />
  );
}
