import { imageStem } from "@jaquelene/imaging/formats";
import { type NamedFile } from "#bridge/files.ts";
import { getImageName } from "#bridge/images.ts";
import { deleteFilesPrompt } from "#renderer/files/delete-files-dialog.tsx";
import { renameFile } from "#renderer/files/files.ts";
import { deleteCommand } from "#renderer/items/delete-command.ts";
import { renameCommand } from "#renderer/items/rename-command.ts";

function toListItem(file: NamedFile) {
  return { id: file.id, name: getImageName(file) };
}

export const fileCommands = [
  renameCommand("file", toListItem, renameFile, imageStem),
  deleteCommand(deleteFilesPrompt, toListItem),
];
