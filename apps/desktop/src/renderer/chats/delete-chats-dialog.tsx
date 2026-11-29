import { useNavigate, useParams } from "@tanstack/react-router";
import { callBackend } from "#renderer/backend/client.ts";
import { DeleteDialog } from "#renderer/selectable-list/delete-dialog.tsx";
import { createDeletePrompt } from "#renderer/selectable-list/delete-prompt.ts";

export const deleteChatsPrompt = createDeletePrompt("chat");

export function DeleteChatsDialog() {
  const navigate = useNavigate();
  const openId = useParams({ strict: false, select: ({ chatId }) => chatId });

  async function deleteChats(chatIds: string[]) {
    if (openId !== undefined && chatIds.includes(openId)) {
      await navigate({ to: "/", replace: true });
    }
    await callBackend((backend) => backend.DeleteChats({ chatIds }));
  }

  return <DeleteDialog prompt={deleteChatsPrompt} onDelete={deleteChats} />;
}
