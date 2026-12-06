import { Schema } from "effect";
import type { Provenance } from "#bridge/files.ts";
import { getImageName, type ImageFile } from "#bridge/images.ts";
import { entryIcons } from "#renderer/files/entry-look.tsx";
import { labelFormat, labelSource } from "#renderer/files/filters/facets.ts";
import { formatDate } from "#renderer/format-time.ts";
import { imageFiles, imageUrl } from "#renderer/images/images.ts";
import { createPreference } from "#renderer/preferences/preference.ts";
import { PanelCard, PanelRow } from "#renderer/side-panel/panel-card.tsx";
import { SidePanelLayout } from "#renderer/side-panel/side-panel-layout.tsx";
import { useStoreSelection } from "#renderer/store.ts";
import { FileCards } from "#renderer/viewer/file-cards.tsx";
import { Unavailable } from "#renderer/viewer/unavailable.tsx";

const openPreference = createPreference("image.panel", Schema.Boolean, true);

function ImageDetails({ image }: { image: ImageFile }) {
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

export function ImageStage({
  imageId,
  provenance,
}: {
  imageId: string;
  provenance: Provenance | null;
}) {
  const image = useStoreSelection(imageFiles, (list) => list?.find(({ id }) => id === imageId));
  if (!image) return <Unavailable />;
  const name = getImageName(image);

  return (
    <SidePanelLayout
      label="Image details"
      openPreference={openPreference}
      contentWidth="w-image-stage"
      details={
        <>
          <ImageDetails image={image} />
          <FileCards fileId={image.id} provenance={provenance} />
        </>
      }
      attachment={{ target: { _tag: "File", id: image.id }, name, icon: entryIcons.image }}
    >
      {(inset) => (
        <div className={`flex h-full items-center justify-center p-6 ${inset}`}>
          <img
            src={imageUrl(image.id, image.width)}
            alt={name}
            decoding="async"
            className="max-h-full max-w-full object-contain"
          />
        </div>
      )}
    </SidePanelLayout>
  );
}
