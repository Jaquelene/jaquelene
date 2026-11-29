import MoreHorizontalIcon from "@hugeicons-pro/core-stroke-rounded/MoreHorizontalIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Menu } from "@jaquelene/ui/menu";
import { Nav } from "@jaquelene/ui/nav";
import { Link } from "@tanstack/react-router";
import { memo, type MouseEvent } from "react";
import type { Chat } from "#bridge/chats.ts";
import type { Selection } from "#renderer/selection.ts";
import { useStore } from "#renderer/store.ts";

export const chatMenu = Menu.createHandle();

export function findChatId(target: unknown) {
  if (!(target instanceof Element)) return undefined;
  return target.closest<HTMLElement>("[data-chat-id]")?.dataset.chatId;
}

interface Props {
  chat: Chat;
  selection: Selection;
  openId: string | undefined;
  menuOpen: boolean;
}

export const ChatRow = memo(function ChatRow({ chat, selection, openId, menuOpen }: Props) {
  const { id, title } = chat;
  const selected = useStore(selection, ({ ids }) => {
    if (ids.has(id)) return true;
    return id === openId && ids.size > 0 ? false : undefined;
  });

  function handleClick(event: MouseEvent) {
    const { metaKey: toggle, shiftKey: extend } = event;
    if (!toggle && !extend) {
      selection.clear();
      return;
    }
    event.preventDefault();
    selection.select(id, { toggle, extend, openId });
  }

  return (
    <Nav.Row active={menuOpen} data-chat-id={id}>
      <Nav.Item
        render={<Link to="/chats/$chatId" params={{ chatId: id }} />}
        selected={selected}
        className="pr-8"
        onClick={handleClick}
      >
        <span className="truncate">{title}</span>
      </Nav.Item>
      <Menu.Trigger handle={chatMenu} render={<Nav.RowAction aria-label="Chat options" />}>
        <HugeiconsIcon icon={MoreHorizontalIcon} />
      </Menu.Trigger>
    </Nav.Row>
  );
});
