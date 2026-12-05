import { imageStem } from "@jaquelene/imaging/formats";
import { getImageName, type NamedAsset } from "#bridge/assets.ts";
import { renameFile } from "#renderer/assets/assets.ts";
import { deleteFilesPrompt } from "#renderer/files/delete-files-dialog.tsx";
import { deleteCommand } from "#renderer/items/delete-command.ts";
import { renameCommand } from "#renderer/items/rename-command.ts";

function toListItem(file: NamedAsset) {
  return { id: file.id, name: getImageName(file) };
}

export const fileCommands = [
  renameCommand("file", toListItem, renameFile, imageStem),
  deleteCommand(deleteFilesPrompt, toListItem),
];
