import PencilEdit02Icon from "@hugeicons-pro/core-stroke-rounded/PencilEdit02Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Nav } from "@jaquelene/ui/nav";
import { Link } from "@tanstack/react-router";
import { useRef } from "react";
import { BackLink } from "#renderer/app-shell/back-link.tsx";
import {
  assistantChatLink,
  assistantChats,
  newChatTitle,
} from "#renderer/assistant/assistant-chats.ts";
import { deleteAssistantChatsPrompt } from "#renderer/assistant/delete-assistant-chats-dialog.tsx";
import { useOpenAssistantChatId } from "#renderer/assistant/use-open-assistant-chat-id.ts";
import { replyingChatIds } from "#renderer/chats/chats.ts";
import { formatAge } from "#renderer/format-time.ts";
import { SelectableList } from "#renderer/items/selectable-list.tsx";
import { minuteClock } from "#renderer/minute-clock.ts";
import { useStore } from "#renderer/store.ts";

export function AssistantSidebar() {
  const newChat = useRef<HTMLAnchorElement>(null);
  const list = useStore(assistantChats) ?? [];
  const now = useStore(minuteClock);
  const replying = useStore(replyingChatIds) ?? [];

  return (
    <Nav.Root aria-label="Assistant">
      <BackLink />
      <Nav.Item render={<Link ref={newChat} to="/assistant/new" />}>
        <HugeiconsIcon icon={PencilEdit02Icon} />
        {newChatTitle}
      </Nav.Item>
      <SelectableList
        label="Chats"
        items={list.map(({ id, title, updatedAt }) => ({
          id,
          name: title,
          ...(!replying.includes(id) && { detail: formatAge(now - updatedAt) }),
        }))}
        openId={useOpenAssistantChatId()}
        getLink={assistantChatLink}
        focusWhenEmpty={newChat}
        deletePrompt={deleteAssistantChatsPrompt}
      />
    </Nav.Root>
  );
}
