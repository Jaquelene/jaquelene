import { getImageName } from "#bridge/assets.ts";
import { fileCommands } from "#renderer/files/file-commands.ts";
import { useOpenFile } from "#renderer/files/use-open-file.ts";
import { ItemTitle } from "#renderer/items/item-title.tsx";

export function FileTitle() {
  const file = useOpenFile();
  return file && <ItemTitle item={file} name={getImageName(file)} commands={fileCommands} />;
}
