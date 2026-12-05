import { Item } from "@jaquelene/ui/item";
import { useEffect } from "react";
import { type Asset, getImageName, type Provenance, usageOf } from "#bridge/assets.ts";
import { ItemPage } from "#renderer/app-shell/item-page.tsx";
import { assetUsage } from "#renderer/assets/assets.ts";
import { Picture } from "#renderer/assets/picture.tsx";
import { FileProvenance } from "#renderer/files/file-provenance.tsx";
import { placePhrases } from "#renderer/files/file-usage.ts";
import { fileReveal } from "#renderer/files/files-view.ts";
import { labelFormat, labelSource } from "#renderer/files/filters/facets.ts";
import { formatDate } from "#renderer/format-time.ts";
import { ValueRows } from "#renderer/items/value-rows.tsx";
import { useStore } from "#renderer/store.ts";

interface Props {
  file: Asset;
  provenance: Provenance | null;
}

export function FilePage({ file, provenance }: Props) {
  useEffect(() => fileReveal.set({ assetId: file.id }), [file.id]);

  const used = usageOf(useStore(assetUsage) ?? {}, file.id);
  const hasSize = file.width > 0 && file.height > 0;
  const places = placePhrases.flatMap(([place, phrase]) =>
    used[place].length > 0 ? [{ label: phrase, value: used[place].join(", ") }] : [],
  );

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
