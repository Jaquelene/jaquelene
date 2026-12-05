import { imageUrl } from "#renderer/images/images.ts";

const thumbnailSize = 20;

export function Thumbnail({ imageId }: { imageId: string }) {
  return (
    <img
      src={imageUrl(imageId, thumbnailSize)}
      alt=""
      loading="lazy"
      decoding="async"
      className="-mx-0.5 size-5 shrink-0 rounded-sm bg-fill object-cover"
    />
  );
}
