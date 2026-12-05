import { getImageName } from "#bridge/assets.ts";
import { deleteFilesPrompt } from "#renderer/files/delete-files-dialog.tsx";
import { renameFileAction, renameFileDialog } from "#renderer/files/rename-file-dialog.tsx";
import { useOpenFile } from "#renderer/files/use-open-file.ts";
import { ActionMenuItems } from "#renderer/items/item-action.tsx";
import { ItemTitle } from "#renderer/items/item-title.tsx";

export function FileTitle() {
  const file = useOpenFile();
  return (
    file && (
      <ItemTitle id={file.id} name={getImageName(file)} deletePrompt={deleteFilesPrompt}>
        <ActionMenuItems
          actions={[renameFileAction]}
          onAction={() => renameFileDialog.openWithPayload(file)}
        />
      </ItemTitle>
    )
  );
}
