import CheckmarkCircle02Icon from "@hugeicons-pro/core-stroke-rounded/CheckmarkCircle02Icon";
import Delete02Icon from "@hugeicons-pro/core-stroke-rounded/Delete02Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { ContextMenu } from "@jaquelene/ui/context-menu";
import { Menu } from "@jaquelene/ui/menu";
import { Nav } from "@jaquelene/ui/nav";
import { useParams } from "@tanstack/react-router";
import { type KeyboardEvent, useState } from "react";
import type { Chat } from "#bridge/chats.ts";
import { chatMenu, ChatRow, findChatId } from "#renderer/chats/chat-row.tsx";
import { chats } from "#renderer/chats/chats.ts";
import { DeleteChatsDialog } from "#renderer/chats/delete-chats-dialog.tsx";
import { getDeleteLabel } from "#renderer/chats/get-delete-label.ts";
import { useChatSelection } from "#renderer/chats/use-chat-selection.ts";
import { useStore } from "#renderer/store.ts";

const noChats: readonly Chat[] = [];

interface MenuTarget {
  id: string;
  isSelected: boolean;
  chats: readonly Chat[];
}

export function ChatList() {
  const list = useStore(chats) ?? noChats;
  const openChatId = useParams({ strict: false, select: ({ chatId }) => chatId });
  const selection = useChatSelection(list, openChatId);
  const [menuTarget, setMenuTarget] = useState<MenuTarget>();
  const [menuOpen, setMenuOpen] = useState(false);
  const [chatsToDelete, setChatsToDelete] = useState(noChats);
  const [confirming, setConfirming] = useState(false);

  function getSelectedChats() {
    const { ids } = selection.get();
    return list.filter(({ id }) => ids.has(id));
  }

  function getMenuTarget(element: EventTarget | undefined): MenuTarget | undefined {
    const id = findChatId(element);
    if (id === undefined) return undefined;
    const isSelected = selection.get().ids.has(id);
    return {
      id,
      isSelected,
      chats: isSelected ? getSelectedChats() : list.filter((chat) => chat.id === id),
    };
  }

  function confirmDelete(targets: readonly Chat[]) {
    setChatsToDelete(targets);
    setConfirming(true);
  }

  function handleKeyDown(event: KeyboardEvent) {
    const isCommand = event.metaKey && !event.ctrlKey && !event.altKey && !event.shiftKey;
    const hasSelection = selection.get().ids.size > 0;

    if (isCommand && event.key.toLowerCase() === "a") {
      selection.selectAll();
    } else if (isCommand && event.key === "Backspace" && hasSelection) {
      confirmDelete(getSelectedChats());
    } else if (event.key === "Escape" && hasSelection) {
      selection.clear();
    } else {
      return;
    }

    event.preventDefault();
    event.stopPropagation();
  }

  const menuItems = menuTarget && (
    <>
      <Menu.Item onClick={() => selection.toggle(menuTarget.id)}>
        <HugeiconsIcon icon={CheckmarkCircle02Icon} />
        {menuTarget.isSelected ? "Deselect" : "Select"}
      </Menu.Item>
      <Menu.Item onClick={() => confirmDelete(menuTarget.chats)}>
        <HugeiconsIcon icon={Delete02Icon} />
        {getDeleteLabel(menuTarget.chats.length)}
      </Menu.Item>
    </>
  );

  return (
    <>
      {list.length > 0 && (
        <ContextMenu.Root onOpenChange={setMenuOpen}>
          <ContextMenu.Trigger
            render={<Nav.Group />}
            onKeyDown={handleKeyDown}
            onContextMenu={(event) => {
              const target = getMenuTarget(event.target);
              if (target) setMenuTarget(target);
              else event.preventBaseUIHandler();
            }}
          >
            <Nav.GroupLabel>Chats</Nav.GroupLabel>
            {list.map(({ id, title }) => (
              <ChatRow
                key={id}
                id={id}
                title={title}
                selection={selection}
                isOpen={id === openChatId}
                menuOpen={menuOpen && menuTarget?.id === id}
              />
            ))}
          </ContextMenu.Trigger>
          <ContextMenu.Content>{menuItems}</ContextMenu.Content>
        </ContextMenu.Root>
      )}
      <Menu.Root
        handle={chatMenu}
        onOpenChange={(open, { trigger }) => {
          if (open) setMenuTarget(getMenuTarget(trigger));
          setMenuOpen(open);
        }}
      >
        <Menu.Content>{menuItems}</Menu.Content>
      </Menu.Root>
      <DeleteChatsDialog
        chats={chatsToDelete}
        openChatId={openChatId}
        open={confirming}
        onOpenChange={setConfirming}
      />
    </>
  );
}
