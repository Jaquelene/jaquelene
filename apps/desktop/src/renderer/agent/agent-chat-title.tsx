import { agentChats } from "#renderer/agent/agent-chats.ts";
import { deleteAgentChatsPrompt } from "#renderer/agent/delete-agent-chats-dialog.tsx";
import { useOpenAgentChatId } from "#renderer/agent/use-open-agent-chat-id.ts";
import { ItemTitle } from "#renderer/items/item-title.tsx";
import { useStore } from "#renderer/store.ts";

export function AgentChatTitle() {
  const openId = useOpenAgentChatId();
  const chat = useStore(agentChats)?.find(({ id }) => id === openId);
  return chat && <ItemTitle id={chat.id} name={chat.title} deletePrompt={deleteAgentChatsPrompt} />;
}
