import { deleteDocumentsPrompt } from "#renderer/documents/delete-documents-dialog.tsx";
import { renameDocument } from "#renderer/documents/documents.ts";
import { asListItem, deleteCommand } from "#renderer/items/delete-command.ts";
import { renameCommand } from "#renderer/items/rename-command.ts";

export const documentCommands = [
  renameCommand("document", asListItem, renameDocument),
  deleteCommand(deleteDocumentsPrompt, asListItem),
];
