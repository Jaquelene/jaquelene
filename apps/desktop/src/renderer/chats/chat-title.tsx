import { deleteChatsPrompt } from "#renderer/chats/delete-chats-dialog.tsx";
import { useChatItems } from "#renderer/chats/use-chat-items.ts";
import { ItemTitle } from "#renderer/selectable-list/item-title.tsx";

export function ChatTitle() {
  return <ItemTitle {...useChatItems()} deletePrompt={deleteChatsPrompt} />;
}
