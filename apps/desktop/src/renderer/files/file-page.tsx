import { Item } from "@jaquelene/ui/item";
import { type Asset, getImageName, usageOf } from "#bridge/assets.ts";
import { ItemPage } from "#renderer/app-shell/item-page.tsx";
import { assetUsage } from "#renderer/assets/assets.ts";
import { Picture } from "#renderer/assets/picture.tsx";
import { placePhrases } from "#renderer/files/file-usage.ts";
import { labelFormat } from "#renderer/files/filters/facets.ts";
import { formatDate } from "#renderer/format-time.ts";
import { StatisticRows } from "#renderer/statistics/statistics-page.tsx";
import { useStore } from "#renderer/store.ts";

export function FilePage({ file }: { file: Asset }) {
  const usage = useStore(assetUsage);
  const used = usage && usageOf(usage, file.id);
  const places = placePhrases.flatMap(([place, phrase]) => {
    const names = used?.[place] ?? [];
    return names.length > 0 ? [{ label: phrase, value: names.join(", ") }] : [];
  });

  return (
    <ItemPage>
      <Item.Sections className="grid-cols-1">
        <div className="grid place-items-center">
          <Picture image={file} label={getImageName(file)} />
        </div>
        <StatisticRows
          title="Details"
          rows={[
            { label: "Format", value: labelFormat(file.mime) },
            { label: "Dimensions", value: `${file.width} × ${file.height}` },
            { label: "Added", value: formatDate(file.createdAt) },
          ]}
        />
        {places.length > 0 && <StatisticRows title="Used in" rows={places} />}
      </Item.Sections>
    </ItemPage>
  );
}
