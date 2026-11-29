import { linkOptions } from "@tanstack/react-router";
import { chats } from "#renderer/chats/chats.ts";
import { deleteChatsPrompt } from "#renderer/chats/delete-chats-dialog.tsx";
import { useOpenChatId } from "#renderer/chats/use-open-chat-id.ts";
import { SelectableList } from "#renderer/items/selectable-list.tsx";
import { useStore } from "#renderer/store.ts";

function getLink(chatId: string) {
  return linkOptions({ to: "/chats/$chatId", params: { chatId } });
}

export function ChatList() {
  const list = useStore(chats) ?? [];

  return (
    <SelectableList
      label="Chats"
      showsLabel
      items={list.map(({ id, title }) => ({ id, name: title }))}
      openId={useOpenChatId()}
      getLink={getLink}
      deletePrompt={deleteChatsPrompt}
    />
  );
}
