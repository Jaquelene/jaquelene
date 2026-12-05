import { deleteAssistantChatsPrompt } from "#renderer/assistant/delete-assistant-chats-dialog.tsx";
import { asListItem, deleteCommand } from "#renderer/items/delete-command.ts";

export const assistantChatCommands = [deleteCommand(deleteAssistantChatsPrompt, asListItem)];
