import { assetUrl } from "#renderer/assets/assets.ts";

const thumbnailSize = 20;

export function Thumbnail({ assetId }: { assetId: string }) {
  return (
    <img
      src={assetUrl(assetId, thumbnailSize)}
      alt=""
      loading="lazy"
      decoding="async"
      className="-mx-0.5 size-5 shrink-0 rounded-sm bg-fill object-cover"
    />
  );
}
