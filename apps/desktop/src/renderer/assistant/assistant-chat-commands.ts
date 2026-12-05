import { deleteAssistantChatsPrompt } from "#renderer/assistant/delete-assistant-chats-dialog.tsx";
import { renameChat } from "#renderer/chats/chats.ts";
import { asListItem, deleteCommand } from "#renderer/items/delete-command.ts";
import { renameCommand } from "#renderer/items/rename-command.ts";

export const assistantChatCommands = [
  renameCommand("chat", asListItem, renameChat),
  deleteCommand(deleteAssistantChatsPrompt, asListItem),
];
