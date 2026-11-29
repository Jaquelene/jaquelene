import { chats } from "#renderer/chats/chats.ts";
import { deleteChatsPrompt } from "#renderer/chats/delete-chats-dialog.tsx";
import { useOpenChatId } from "#renderer/chats/use-open-chat-id.ts";
import { ItemTitle } from "#renderer/items/item-title.tsx";
import { useStore } from "#renderer/store.ts";

export function ChatTitle() {
  const openId = useOpenChatId();
  const chat = useStore(chats)?.find(({ id }) => id === openId);
  return chat && <ItemTitle id={chat.id} name={chat.title} deletePrompt={deleteChatsPrompt} />;
}
