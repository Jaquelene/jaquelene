import { getRouteApi } from "@tanstack/react-router";
import { deleteAgentChatsPrompt } from "#renderer/agent/delete-agent-chats-dialog.tsx";
import { ItemTitle } from "#renderer/items/item-title.tsx";

const agentChatRoute = getRouteApi("/agent/$chatId");

export function AgentChatTitle() {
  const chat = agentChatRoute.useMatch({ select: ({ loaderData }) => loaderData?.chat });
  return chat && <ItemTitle id={chat.id} name={chat.title} deletePrompt={deleteAgentChatsPrompt} />;
}
