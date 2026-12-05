import PencilEdit02Icon from "@hugeicons-pro/core-stroke-rounded/PencilEdit02Icon";
import { getImageName, type NamedAsset } from "#bridge/assets.ts";
import { deleteFilesPrompt } from "#renderer/files/delete-files-dialog.tsx";
import { renameFileDialog } from "#renderer/files/rename-file-dialog.tsx";
import { deleteCommand } from "#renderer/items/delete-command.ts";
import type { ItemCommand } from "#renderer/items/item-command.tsx";

const renameFileCommand: ItemCommand<NamedAsset> = {
  id: "rename",
  label: "Rename",
  menuLabel: () => "Rename…",
  icon: PencilEdit02Icon,
  shortcut: { key: "F2" },
  single: true,
  run: ([file]) => {
    if (file) renameFileDialog.openWithPayload(file);
  },
};

export const fileCommands = [
  renameFileCommand,
  deleteCommand(deleteFilesPrompt, (file: NamedAsset) => ({
    id: file.id,
    name: getImageName(file),
  })),
];
