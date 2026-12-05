import { deleteCampaignsPrompt } from "#renderer/campaigns/delete-campaigns-dialog.tsx";
import { asListItem, deleteCommand } from "#renderer/items/delete-command.ts";

export const campaignCommands = [deleteCommand(deleteCampaignsPrompt, asListItem)];
