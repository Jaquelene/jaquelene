import { asListItem, deleteCommand } from "#renderer/items/delete-command.ts";
import { deleteScenariosPrompt } from "#renderer/scenarios/delete-scenarios-dialog.tsx";

export const scenarioCommands = [deleteCommand(deleteScenariosPrompt, asListItem)];
