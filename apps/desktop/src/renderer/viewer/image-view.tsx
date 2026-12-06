import { useEffect } from "react";
import { getImageName } from "#bridge/images.ts";
import { labelFormat, labelSource } from "#renderer/files/filters/facets.ts";
import { formatDate } from "#renderer/format-time.ts";
import { imageFiles, imageUrl } from "#renderer/images/images.ts";
import { PanelCard, PanelRow } from "#renderer/side-panel/panel-card.tsx";
import { useStoreSelection } from "#renderer/store.ts";
import { Unavailable } from "#renderer/viewer/unavailable.tsx";

function useImage(imageId: string | undefined) {
  return useStoreSelection(imageFiles, (list) => list?.find(({ id }) => id === imageId));
}

export function usePreloadImage(fileId: string | undefined) {
  const image = useImage(fileId);

  useEffect(() => {
    if (image) new Image().src = imageUrl(image.id, image.width);
  }, [image]);
}

export function ImageView({ imageId }: { imageId: string }) {
  const image = useImage(imageId);
  if (!image) return <Unavailable />;

  return (
    <div className="flex h-full items-center justify-center p-6">
      <img
        src={imageUrl(image.id, image.width)}
        alt={getImageName(image)}
        decoding="async"
        className="max-h-full max-w-full object-contain"
      />
    </div>
  );
}

export function ImageDetails({ imageId }: { imageId: string }) {
  const image = useImage(imageId);
  if (!image) return null;
  const hasSize = image.width > 0 && image.height > 0;

  return (
    <PanelCard>
      <dl className="grid gap-2">
        <PanelRow label="Source">{labelSource(image.source)}</PanelRow>
        <PanelRow label="Format">{labelFormat(image.mime)}</PanelRow>
        {hasSize && <PanelRow label="Dimensions">{`${image.width} × ${image.height}`}</PanelRow>}
        <PanelRow label="Added">{formatDate(image.createdAt)}</PanelRow>
      </dl>
    </PanelCard>
  );
}
