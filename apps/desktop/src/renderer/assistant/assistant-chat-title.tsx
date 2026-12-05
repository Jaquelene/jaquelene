import { getRouteApi } from "@tanstack/react-router";
import { assistantChatCommands } from "#renderer/assistant/assistant-chat-commands.ts";
import { ItemTitle } from "#renderer/items/item-title.tsx";

const assistantChatRoute = getRouteApi("/assistant/$chatId");

export function AssistantChatTitle() {
  const chat = assistantChatRoute.useMatch({ select: ({ loaderData }) => loaderData?.chat });
  return (
    chat && (
      <ItemTitle
        item={{ id: chat.id, name: chat.title }}
        name={chat.title}
        commands={assistantChatCommands}
      />
    )
  );
}
