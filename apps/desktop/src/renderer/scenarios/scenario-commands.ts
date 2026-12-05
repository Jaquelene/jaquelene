import { asListItem, deleteCommand } from "#renderer/items/delete-command.ts";
import { renameCommand } from "#renderer/items/rename-command.ts";
import { deleteScenariosPrompt } from "#renderer/scenarios/delete-scenarios-dialog.tsx";
import { renameScenario } from "#renderer/scenarios/scenarios.ts";

export const scenarioCommands = [
  renameCommand("scenario", asListItem, renameScenario),
  deleteCommand(deleteScenariosPrompt, asListItem),
];
