import { getImageName } from "#bridge/assets.ts";
import { deleteFilesPrompt } from "#renderer/files/delete-files-dialog.tsx";
import { useOpenFile } from "#renderer/files/use-open-file.ts";
import { ItemTitle } from "#renderer/items/item-title.tsx";

export function FileTitle() {
  const file = useOpenFile();
  return (
    file && <ItemTitle id={file.id} name={getImageName(file)} deletePrompt={deleteFilesPrompt} />
  );
}
