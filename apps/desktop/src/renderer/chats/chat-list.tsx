import CheckmarkCircle02Icon from "@hugeicons-pro/core-stroke-rounded/CheckmarkCircle02Icon";
import Delete02Icon from "@hugeicons-pro/core-stroke-rounded/Delete02Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { ContextMenu } from "@jaquelene/ui/context-menu";
import { Menu } from "@jaquelene/ui/menu";
import { Nav } from "@jaquelene/ui/nav";
import { toasts } from "@jaquelene/ui/toast";
import { useNavigate, useParams, useRouter } from "@tanstack/react-router";
import { type KeyboardEvent, useEffect, useLayoutEffect, useState } from "react";
import type { Chat } from "#bridge/chats.ts";
import { callBackend } from "#renderer/backend/client.ts";
import { chatMenu, ChatRow, findChatId } from "#renderer/chats/chat-row.tsx";
import { chats } from "#renderer/chats/chats.ts";
import { DeleteChatsDialog } from "#renderer/chats/delete-chats-dialog.tsx";
import { getDeleteLabel } from "#renderer/chats/get-delete-label.ts";
import { createSelection } from "#renderer/selection.ts";
import { useStore } from "#renderer/store.ts";

const noChats: readonly Chat[] = [];

interface MenuTarget {
  id: string;
  isSelected: boolean;
  chats: readonly Chat[];
}

export function ChatList() {
  const list = useStore(chats) ?? noChats;
  const openId = useParams({ strict: false, select: ({ chatId }) => chatId });
  const router = useRouter();
  const navigate = useNavigate();
  const [selection] = useState(createSelection);
  const [menuTarget, setMenuTarget] = useState<MenuTarget>();
  const [menuOpen, setMenuOpen] = useState(false);
  const [chatsToDelete, setChatsToDelete] = useState(noChats);
  const [confirming, setConfirming] = useState(false);

  useLayoutEffect(() => selection.setOrder(list.map(({ id }) => id)), [selection, list]);

  useEffect(
    () =>
      router.subscribe("onBeforeNavigate", ({ hrefChanged }) => {
        if (hrefChanged) selection.clear();
      }),
    [router, selection],
  );

  function getSelectedChats() {
    const { ids } = selection.get();
    return list.filter(({ id }) => ids.has(id));
  }

  function targetMenu(element: unknown) {
    const id = findChatId(element);
    if (id === undefined) return false;
    const isSelected = selection.get().ids.has(id);
    setMenuTarget({
      id,
      isSelected,
      chats: isSelected ? getSelectedChats() : list.filter((chat) => chat.id === id),
    });
    return true;
  }

  function confirmDelete(targets: readonly Chat[]) {
    setChatsToDelete(targets);
    setConfirming(true);
  }

  async function deleteChats() {
    const chatIds = chatsToDelete.map(({ id }) => id);
    try {
      if (openId !== undefined && chatIds.includes(openId)) {
        await navigate({ to: "/", replace: true });
      }
      await callBackend((backend) => backend.DeleteChats({ chatIds }));
    } catch {
      toasts.add({
        title: `Couldn’t delete the ${chatIds.length === 1 ? "chat" : "chats"}. Try again.`,
      });
    }
  }

  function handleKeyDown(event: KeyboardEvent) {
    const isCommand = event.metaKey && !event.ctrlKey && !event.altKey && !event.shiftKey;
    const hasSelection = selection.get().ids.size > 0;

    if (isCommand && event.key.toLowerCase() === "a") selection.selectAll();
    else if (isCommand && event.key === "Backspace" && hasSelection) {
      confirmDelete(getSelectedChats());
    } else if (event.key === "Escape" && hasSelection) selection.clear();
    else return;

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
              if (!targetMenu(event.target)) event.preventBaseUIHandler();
            }}
          >
            <Nav.GroupLabel>Chats</Nav.GroupLabel>
            {list.map((chat) => (
              <ChatRow
                key={chat.id}
                chat={chat}
                selection={selection}
                openId={openId}
                menuOpen={menuOpen && menuTarget?.id === chat.id}
              />
            ))}
          </ContextMenu.Trigger>
          <ContextMenu.Content>{menuItems}</ContextMenu.Content>
        </ContextMenu.Root>
      )}
      <Menu.Root
        handle={chatMenu}
        onOpenChange={(open, { trigger }) => {
          if (open) targetMenu(trigger);
          setMenuOpen(open);
        }}
      >
        <Menu.Content>{menuItems}</Menu.Content>
      </Menu.Root>
      <DeleteChatsDialog
        chats={chatsToDelete}
        open={confirming}
        onOpenChange={setConfirming}
        onDelete={() => void deleteChats()}
      />
    </>
  );
}
