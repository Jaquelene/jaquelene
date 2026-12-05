import { getImageName } from "#bridge/assets.ts";
import { assets } from "#renderer/assets/assets.ts";
import { deleteFilesPrompt } from "#renderer/files/delete-files-dialog.tsx";
import { useOpenFileId } from "#renderer/files/use-open-file-id.ts";
import { ItemTitle } from "#renderer/items/item-title.tsx";
import { useStoreSelection } from "#renderer/store.ts";

export function FileTitle() {
  const openId = useOpenFileId();
  const file = useStoreSelection(assets, (list) => list?.find(({ id }) => id === openId));
  return (
    file && <ItemTitle id={file.id} name={getImageName(file)} deletePrompt={deleteFilesPrompt} />
  );
}
