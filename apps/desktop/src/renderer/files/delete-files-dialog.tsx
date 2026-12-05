import { useRouter } from "@tanstack/react-router";
import { forgetItemPages } from "#renderer/app-shell/section-pages.ts";
import { describeFileUsage } from "#renderer/files/file-usage.ts";
import { deleteFiles } from "#renderer/files/files.ts";
import { useOpenFileId } from "#renderer/files/use-open-file.ts";
import { DeleteDialog } from "#renderer/items/delete-dialog.tsx";
import { createDeletePrompt } from "#renderer/items/delete-prompt.ts";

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
