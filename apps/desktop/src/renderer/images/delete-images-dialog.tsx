import type { AssetUsage } from "#bridge/assets.ts";
import { assetUsage, deleteImages } from "#renderer/assets/assets.ts";
import { usageOf } from "#renderer/images/image-filters.ts";
import { DeleteDialog } from "#renderer/items/delete-dialog.tsx";
import { createDeletePrompt } from "#renderer/items/delete-prompt.ts";
import type { ListItem } from "#renderer/items/list-item.ts";
import { useStore } from "#renderer/store.ts";

export const deleteImagesPrompt = createDeletePrompt("image");

const placePhrases: readonly [keyof AssetUsage, string][] = [
  ["covers", "Cover of"],
  ["documents", "Shown in"],
  ["chats", "Made in"],
];

function UsageWarning({ items }: { items: readonly ListItem[] }) {
  const usage = useStore(assetUsage);
  if (!usage) return null;
  const used = items.map(({ id }) => usageOf(usage, id));
  return placePhrases.map(([place, phrase]) => {
    const names = new Set(used.flatMap((use) => use[place]));
    if (names.size === 0) return null;
    return ` ${phrase} ${[...names].map((name) => `“${name}”`).join(", ")}.`;
  });
}

export function DeleteImagesDialog() {
  return (
    <DeleteDialog
      deletePrompt={deleteImagesPrompt}
      onDelete={deleteImages}
      renderWarning={(items) => <UsageWarning items={items} />}
    />
  );
}
