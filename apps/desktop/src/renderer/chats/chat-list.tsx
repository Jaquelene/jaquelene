import { Link } from "@tanstack/react-router";
import { deleteChatsPrompt } from "#renderer/chats/delete-chats-dialog.tsx";
import { useChatItems } from "#renderer/chats/use-chat-items.ts";
import { SelectableList } from "#renderer/selectable-list/selectable-list.tsx";

function renderLink(chatId: string) {
  return <Link to="/chats/$chatId" params={{ chatId }} />;
}

export function ChatList() {
  return (
    <SelectableList
      {...useChatItems()}
      label="Chats"
      showsLabel
      renderLink={renderLink}
      deletePrompt={deleteChatsPrompt}
    />
  );
}
