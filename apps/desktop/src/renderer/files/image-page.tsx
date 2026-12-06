import { Item } from "@jaquelene/ui/item";
import { type Provenance, usageOf } from "#bridge/files.ts";
import { getImageName, type ImageFile } from "#bridge/images.ts";
import { ItemPage } from "#renderer/app-shell/item-page.tsx";
import { ProvenanceSection } from "#renderer/files/file-provenance.tsx";
import { describePlaces } from "#renderer/files/file-usage.ts";
import { fileUsage } from "#renderer/files/files.ts";
import { labelFormat, labelSource } from "#renderer/files/filters/facets.ts";
import { formatDate } from "#renderer/format-time.ts";
import { Picture } from "#renderer/images/picture.tsx";
import { ValueRows } from "#renderer/items/value-rows.tsx";
import { useStore } from "#renderer/store.ts";

interface Props {
  image: ImageFile;
  provenance: Provenance | null;
}

export function ImagePage({ image, provenance }: Props) {
  const used = usageOf(useStore(fileUsage) ?? {}, image.id);
  const hasSize = image.width > 0 && image.height > 0;
  const places = describePlaces([used]).map(({ phrase, names }) => ({
    label: phrase,
    value: names.join(", "),
  }));

  return (
    <ItemPage>
      <Item.Sections className="grid-cols-1">
        <div className="grid place-items-center">
          <Picture image={image} label={getImageName(image)} />
        </div>
        <ValueRows
          title="Details"
          rows={[
            { label: "Source", value: labelSource(image.source) },
            { label: "Format", value: labelFormat(image.mime) },
            ...(hasSize
              ? [{ label: "Dimensions", value: `${image.width} × ${image.height}` }]
              : []),
            { label: "Added", value: formatDate(image.createdAt) },
          ]}
        />
        {provenance && <ProvenanceSection provenance={provenance} />}
        {places.length > 0 && <ValueRows title="Used in" rows={places} />}
      </Item.Sections>
    </ItemPage>
  );
}
