import { useNavigate } from "@tanstack/react-router";
import { callBackend } from "#renderer/backend/client.ts";
import { forgetDrafts } from "#renderer/chats/drafts.ts";
import { useOpenChatId } from "#renderer/chats/use-open-chat-id.ts";
import { DeleteDialog } from "#renderer/items/delete-dialog.tsx";
import { createDeletePrompt } from "#renderer/items/delete-prompt.ts";

export const deleteChatsPrompt = createDeletePrompt("chat");

export function DeleteChatsDialog() {
  const navigate = useNavigate();
  const openId = useOpenChatId();

  async function deleteChats(chatIds: string[]) {
    if (openId !== undefined && chatIds.includes(openId)) {
      await navigate({ to: "/", replace: true });
    }
    await callBackend((backend) => backend.DeleteChats({ chatIds }));
    forgetDrafts(chatIds);
  }

  return <DeleteDialog deletePrompt={deleteChatsPrompt} onDelete={deleteChats} />;
}
