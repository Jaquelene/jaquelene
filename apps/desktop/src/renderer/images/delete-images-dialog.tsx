import { assetUsage, deleteImages } from "#renderer/assets/assets.ts";
import { usageOf } from "#renderer/images/image-filters.ts";
import { DeleteDialog } from "#renderer/items/delete-dialog.tsx";
import { createDeletePrompt } from "#renderer/items/delete-prompt.ts";
import type { ListItem } from "#renderer/items/list-item.ts";
import { useStore } from "#renderer/store.ts";

export const deleteImagesPrompt = createDeletePrompt("image");

function listNames(names: readonly string[]) {
  return names.map((name) => `“${name}”`).join(", ");
}

function UsageWarning({ items }: { items: readonly ListItem[] }) {
  const usage = useStore(assetUsage);
  if (!usage) return null;
  const used = items.map(({ id }) => usageOf(usage, id));
  const covers = new Set(used.flatMap(({ covers }) => covers));
  const documents = new Set(used.flatMap(({ documents }) => documents));
  const chats = new Set(used.flatMap(({ chats }) => chats));
  return (
    <>
      {covers.size > 0 &&
        ` ${covers.size === 1 ? "Cover" : "Covers"} of ${listNames([...covers])}.`}
      {documents.size > 0 && ` Shown in ${listNames([...documents])}.`}
      {chats.size > 0 && ` Made in ${listNames([...chats])}.`}
    </>
  );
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
