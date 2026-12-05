import { assistantChatCommands } from "#renderer/assistant/assistant-chat-commands.ts";
import { assistantChats } from "#renderer/assistant/assistant-chats.ts";
import { useOpenAssistantChatId } from "#renderer/assistant/use-open-assistant-chat-id.ts";
import { ItemTitle } from "#renderer/items/item-title.tsx";
import { useStoreSelection } from "#renderer/store.ts";

export function AssistantChatTitle() {
  const chatId = useOpenAssistantChatId();
  const chat = useStoreSelection(assistantChats, (list) => list?.find(({ id }) => id === chatId));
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
