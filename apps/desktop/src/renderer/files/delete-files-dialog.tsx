import { useRouter } from "@tanstack/react-router";
import { usageOf } from "#bridge/assets.ts";
import { matchHref } from "#renderer/app-shell/match-href.ts";
import { forgetSectionPages } from "#renderer/app-shell/section-pages.ts";
import { assetUsage, deleteFiles } from "#renderer/assets/assets.ts";
import { placePhrases } from "#renderer/files/file-usage.ts";
import { useOpenFileId } from "#renderer/files/use-open-file-id.ts";
import { DeleteDialog, quoteNames } from "#renderer/items/delete-dialog.tsx";
import { createDeletePrompt } from "#renderer/items/delete-prompt.ts";
import type { ListItem } from "#renderer/items/list-item.ts";
import { useStore } from "#renderer/store.ts";

export const deleteFilesPrompt = createDeletePrompt("file");

function UsageWarning({ items }: { items: readonly ListItem[] }) {
  const usage = useStore(assetUsage);
  if (!usage) return null;
  const used = items.map(({ id }) => usageOf(usage, id));
  return placePhrases.map(([place, phrase]) => {
    const names = new Set(used.flatMap((use) => use[place]));
    if (names.size === 0) return null;
    return ` ${phrase} ${quoteNames(names)}.`;
  });
}

export function DeleteFilesDialog() {
  const router = useRouter();
  const openId = useOpenFileId();

  async function deleteAll(fileIds: readonly string[]) {
    if (openId !== undefined && fileIds.includes(openId)) {
      await router.navigate({ to: "/files", replace: true });
    }
    await deleteFiles(fileIds);
    forgetSectionPages((href) => {
      const [, { fileId }] = matchHref(router, href);
      return fileIds.some((id) => id === fileId);
    });
  }

  return (
    <DeleteDialog
      deletePrompt={deleteFilesPrompt}
      onDelete={deleteAll}
      renderWarning={(items) => <UsageWarning items={items} />}
    />
  );
}
