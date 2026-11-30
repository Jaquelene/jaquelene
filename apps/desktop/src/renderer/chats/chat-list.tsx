import { linkOptions } from "@tanstack/react-router";
import type { ComponentProps } from "react";
import { chats } from "#renderer/chats/chats.ts";
import { deleteChatsPrompt } from "#renderer/chats/delete-chats-dialog.tsx";
import { useOpenChatId } from "#renderer/chats/use-open-chat-id.ts";
import { SelectableList } from "#renderer/items/selectable-list.tsx";
import { useStore } from "#renderer/store.ts";

function getLink(chatId: string) {
  return linkOptions({ to: "/chats/$chatId", params: { chatId } });
}

type Props = Pick<ComponentProps<typeof SelectableList>, "focusWhenEmpty">;

export function ChatList({ focusWhenEmpty }: Props) {
  const list = useStore(chats) ?? [];

  return (
    <SelectableList
      label="Chats"
      showsLabel
      items={list.map(({ id, title }) => ({ id, name: title }))}
      openId={useOpenChatId()}
      getLink={getLink}
      focusWhenEmpty={focusWhenEmpty}
      deletePrompt={deleteChatsPrompt}
    />
  );
}
