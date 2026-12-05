import { deleteDocumentsPrompt } from "#renderer/documents/delete-documents-dialog.tsx";
import { asListItem, deleteCommand } from "#renderer/items/delete-command.ts";

export const documentCommands = [deleteCommand(deleteDocumentsPrompt, asListItem)];
