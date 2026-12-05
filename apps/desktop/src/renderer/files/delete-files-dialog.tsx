import { useRouter } from "@tanstack/react-router";
import { usageOf } from "#bridge/assets.ts";
import { forgetItemPages } from "#renderer/app-shell/section-pages.ts";
import { assetUsage, deleteFiles } from "#renderer/assets/assets.ts";
import { placePhrases } from "#renderer/files/file-usage.ts";
import { useOpenFileId } from "#renderer/files/use-open-file.ts";
import { DeleteDialog } from "#renderer/items/delete-dialog.tsx";
import { createDeletePrompt, quoteNames } from "#renderer/items/delete-prompt.ts";
import type { ListItem } from "#renderer/items/list-item.ts";

async function describeFileUsage(items: readonly ListItem[]) {
  const usage = await assetUsage.load();
  const used = items.map(({ id }) => usageOf(usage, id));
  return placePhrases
    .map(([place, phrase]) => {
      const names = new Set(used.flatMap((use) => use[place]));
      return names.size === 0 ? "" : ` ${phrase} ${quoteNames(names)}.`;
    })
    .join("");
}

export const deleteFilesPrompt = createDeletePrompt("file", describeFileUsage);

export function DeleteFilesDialog() {
  const router = useRouter();
  const openId = useOpenFileId();

  async function deleteAll(fileIds: readonly string[]) {
    if (openId !== undefined && fileIds.includes(openId)) {
      await router.navigate({ to: "/files", replace: true });
    }
    await deleteFiles(fileIds);
    forgetItemPages(router, "fileId", fileIds);
  }

  return <DeleteDialog deletePrompt={deleteFilesPrompt} onDelete={deleteAll} />;
}
