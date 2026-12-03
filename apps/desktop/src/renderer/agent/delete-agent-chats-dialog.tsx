import { useNavigate } from "@tanstack/react-router";
import { agentPanel, changeAgentPanel } from "#renderer/agent/agent-panel-state.ts";
import { useOpenAgentChatId } from "#renderer/agent/use-open-agent-chat-id.ts";
import { callBackend } from "#renderer/backend/client.ts";
import { forgetDrafts } from "#renderer/chats/drafts.ts";
import { DeleteDialog } from "#renderer/items/delete-dialog.tsx";
import { createDeletePrompt } from "#renderer/items/delete-prompt.ts";

export const deleteAgentChatsPrompt = createDeletePrompt("chat");

export function DeleteAgentChatsDialog() {
  const navigate = useNavigate();
  const openId = useOpenAgentChatId();

  async function deleteAgentChats(chatIds: string[]) {
    if (openId !== undefined && chatIds.includes(openId)) {
      await navigate({ to: "/agent/new", replace: true });
    }
    const { chatId } = agentPanel.get();
    if (chatId !== null && chatIds.includes(chatId)) changeAgentPanel({ chatId: null });
    await callBackend((backend) => backend.DeleteChats({ chatIds }));
    forgetDrafts(chatIds);
  }

  return <DeleteDialog deletePrompt={deleteAgentChatsPrompt} onDelete={deleteAgentChats} />;
}
