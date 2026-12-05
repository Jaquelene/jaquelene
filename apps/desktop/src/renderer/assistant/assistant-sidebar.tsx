import PencilEdit02Icon from "@hugeicons-pro/core-stroke-rounded/PencilEdit02Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Nav } from "@jaquelene/ui/nav";
import { Link } from "@tanstack/react-router";
import { useRef } from "react";
import { useReturnShortcut } from "#renderer/app-shell/use-return-shortcut.ts";
import {
  assistantChatLink,
  assistantChats,
  newChatTitle,
} from "#renderer/assistant/assistant-chats.ts";
import { deleteAssistantChatsPrompt } from "#renderer/assistant/delete-assistant-chats-dialog.tsx";
import { useOpenAssistantChatId } from "#renderer/assistant/use-open-assistant-chat-id.ts";
import { ChatStatusMark, useChatStatus } from "#renderer/chats/chat-status.tsx";
import { useChatAge } from "#renderer/chats/use-chat-age.ts";
import { SelectableList } from "#renderer/items/selectable-list.tsx";
import { useStore } from "#renderer/store.ts";

export function AssistantSidebar() {
  useReturnShortcut();
  const newChat = useRef<HTMLAnchorElement>(null);
  const list = useStore(assistantChats) ?? [];
  const chatAge = useChatAge();
  const chatStatus = useChatStatus();

  return (
    <Nav.Root aria-label="Assistant">
      <Nav.Item render={<Link ref={newChat} to="/assistant/new" />}>
        <HugeiconsIcon icon={PencilEdit02Icon} />
        {newChatTitle}
      </Nav.Item>
      <SelectableList
        label="Chats"
        items={list.map((chat) => ({
          id: chat.id,
          name: chat.title,
          detail: chatAge(chat),
          status: chatStatus(chat.id),
        }))}
        renderItem={({ name, status }) => ({
          content: (
            <>
              <ChatStatusMark status={status} />
              <span
                className={`truncate ${status === "waiting" ? "font-semibold text-foreground" : ""}`}
              >
                {name}
              </span>
            </>
          ),
        })}
        openId={useOpenAssistantChatId()}
        getLink={assistantChatLink}
        focusWhenEmpty={newChat}
        deletePrompt={deleteAssistantChatsPrompt}
      />
    </Nav.Root>
  );
}
