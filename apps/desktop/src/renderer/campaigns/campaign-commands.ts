import { deleteCampaignsPrompt } from "#renderer/campaigns/delete-campaigns-dialog.tsx";
import { renameChat } from "#renderer/chats/chats.ts";
import { asListItem, deleteCommand } from "#renderer/items/delete-command.ts";
import { renameCommand } from "#renderer/items/rename-command.ts";

export const campaignCommands = [
  renameCommand("campaign", asListItem, renameChat),
  deleteCommand(deleteCampaignsPrompt, asListItem),
];
