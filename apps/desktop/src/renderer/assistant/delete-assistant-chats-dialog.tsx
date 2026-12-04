import { useNavigate } from "@tanstack/react-router";
import { useOpenAssistantChatId } from "#renderer/assistant/use-open-assistant-chat-id.ts";
import { deleteChats } from "#renderer/chats/chats.ts";
import { DeleteDialog } from "#renderer/items/delete-dialog.tsx";
import { createDeletePrompt } from "#renderer/items/delete-prompt.ts";

export const deleteAssistantChatsPrompt = createDeletePrompt("chat");

export function DeleteAssistantChatsDialog() {
  const navigate = useNavigate();
  const openId = useOpenAssistantChatId();

  async function deleteAssistantChats(chatIds: string[]) {
    if (openId !== undefined && chatIds.includes(openId)) {
      await navigate({ to: "/assistant/new", replace: true });
    }
    await deleteChats(chatIds);
  }

  return <DeleteDialog deletePrompt={deleteAssistantChatsPrompt} onDelete={deleteAssistantChats} />;
}
