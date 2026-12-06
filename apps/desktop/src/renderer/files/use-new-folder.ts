import { toasts } from "@jaquelene/ui/toast";
import { useRevealFiles } from "#renderer/files/files-view.ts";
import { createFolder, useOpenFolderId } from "#renderer/files/folders.ts";
import { nameDialog } from "#renderer/name-dialog.tsx";

export function useNewFolder() {
  const parentId = useOpenFolderId();
  const revealFiles = useRevealFiles(parentId);

  return () =>
    nameDialog.openWithPayload({
      title: "New folder",
      label: "Folder name",
      action: "Create",
      name: "",
      submit: (name) =>
        void createFolder(name, parentId).then(
          (id) => revealFiles([{ id }]),
          () => toasts.add({ title: "Couldn’t create the folder. Try again." }),
        ),
    });
}
