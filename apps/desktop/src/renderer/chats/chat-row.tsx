import MoreHorizontalIcon from "@hugeicons-pro/core-stroke-rounded/MoreHorizontalIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Menu } from "@jaquelene/ui/menu";
import { Nav } from "@jaquelene/ui/nav";
import { Link } from "@tanstack/react-router";
import { memo, type MouseEvent, useSyncExternalStore } from "react";
import type { Selection } from "#renderer/selection.ts";

export const chatMenu = Menu.createHandle();

export function findChatId(element: EventTarget | undefined) {
  if (!(element instanceof Element)) return undefined;
  return element.closest<HTMLElement>("[data-chat-id]")?.dataset.chatId;
}

interface Props {
  id: string;
  title: string;
  selection: Selection;
  isOpen: boolean;
  menuOpen: boolean;
}

export const ChatRow = memo(function ChatRow({ id, title, selection, isOpen, menuOpen }: Props) {
  const selected = useSyncExternalStore(selection.subscribe, () => {
    const { ids } = selection.get();
    if (ids.has(id)) return true;
    return isOpen && ids.size > 0 ? false : undefined;
  });

  function handleClick(event: MouseEvent) {
    const { metaKey: toggle, shiftKey: extend } = event;
    if (!toggle && !extend) {
      selection.clear();
      return;
    }
    event.preventDefault();
    selection.select(id, { toggle, extend });
  }

  return (
    <Nav.Row active={menuOpen} data-chat-id={id}>
      <Nav.Item
        render={<Link to="/chats/$chatId" params={{ chatId: id }} />}
        selected={selected}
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
