import { getRouteApi } from "@tanstack/react-router";
import { deleteAssistantChatsPrompt } from "#renderer/assistant/delete-assistant-chats-dialog.tsx";
import { ItemTitle } from "#renderer/items/item-title.tsx";

const assistantChatRoute = getRouteApi("/assistant/$chatId");

export function AssistantChatTitle() {
  const chat = assistantChatRoute.useMatch({ select: ({ loaderData }) => loaderData?.chat });
  return (
    chat && <ItemTitle id={chat.id} name={chat.title} deletePrompt={deleteAssistantChatsPrompt} />
  );
}
