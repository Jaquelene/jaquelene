import { Item } from "@jaquelene/ui/item";
import { useEffect } from "react";
import { usageOf } from "#bridge/files.ts";
import { getImageName, type ImageFile, type Provenance } from "#bridge/images.ts";
import { ItemPage } from "#renderer/app-shell/item-page.tsx";
import { FileProvenance } from "#renderer/files/file-provenance.tsx";
import { describePlaces } from "#renderer/files/file-usage.ts";
import { fileReveal } from "#renderer/files/files-view.ts";
import { fileUsage } from "#renderer/files/files.ts";
import { labelFormat, labelSource } from "#renderer/files/filters/facets.ts";
import { formatDate } from "#renderer/format-time.ts";
import { Picture } from "#renderer/images/picture.tsx";
import { ValueRows } from "#renderer/items/value-rows.tsx";
import { useStore } from "#renderer/store.ts";

interface Props {
  file: ImageFile;
  provenance: Provenance | null;
}

export function FilePage({ file, provenance }: Props) {
  useEffect(() => fileReveal.set({ imageId: file.id }), [file.id]);

  const used = usageOf(useStore(fileUsage) ?? {}, file.id);
  const hasSize = file.width > 0 && file.height > 0;
  const places = describePlaces([used]).map(({ phrase, names }) => ({
    label: phrase,
    value: names.join(", "),
  }));

  return (
    <ItemPage>
      <Item.Sections className="grid-cols-1">
        <div className="grid place-items-center">
          <Picture image={file} label={getImageName(file)} />
        </div>
        <ValueRows
          title="Details"
          rows={[
            { label: "Source", value: labelSource(file.source) },
            { label: "Format", value: labelFormat(file.mime) },
            ...(hasSize ? [{ label: "Dimensions", value: `${file.width} × ${file.height}` }] : []),
            { label: "Added", value: formatDate(file.createdAt) },
          ]}
        />
        {provenance && <FileProvenance provenance={provenance} />}
        {places.length > 0 && <ValueRows title="Used in" rows={places} />}
      </Item.Sections>
    </ItemPage>
  );
}
