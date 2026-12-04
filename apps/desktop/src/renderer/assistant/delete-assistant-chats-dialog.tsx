import { useNavigate } from "@tanstack/react-router";
import { useOpenAssistantChatId } from "#renderer/assistant/use-open-assistant-chat-id.ts";
import { callBackend } from "#renderer/backend/client.ts";
import { forgetDrafts } from "#renderer/chats/drafts.ts";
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
    await callBackend((backend) => backend.DeleteChats({ chatIds }));
    forgetDrafts(chatIds);
  }

  return <DeleteDialog deletePrompt={deleteAssistantChatsPrompt} onDelete={deleteAssistantChats} />;
}
