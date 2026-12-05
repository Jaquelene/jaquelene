import PencilEdit02Icon from "@hugeicons-pro/core-stroke-rounded/PencilEdit02Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Nav } from "@jaquelene/ui/nav";
import { Link } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { useReturnShortcut } from "#renderer/app-shell/use-return-shortcut.ts";
import {
  assistantChatLink,
  assistantChats,
  newChatTitle,
} from "#renderer/assistant/assistant-chats.ts";
import { deleteAssistantChatsPrompt } from "#renderer/assistant/delete-assistant-chats-dialog.tsx";
import { useOpenAssistantChatId } from "#renderer/assistant/use-open-assistant-chat-id.ts";
import { type ChatHeading, useChatGroups } from "#renderer/chats/chat-groups.ts";
import { ChatStatusMark, useChatStatus } from "#renderer/chats/chat-status.tsx";
import { useChatAge } from "#renderer/chats/use-chat-age.ts";
import { SelectableList } from "#renderer/items/selectable-list.tsx";
import { useStore } from "#renderer/store.ts";

export function AssistantSidebar() {
  useReturnShortcut();
  const newChat = useRef<HTMLAnchorElement>(null);
  const list = useStore(assistantChats) ?? [];
  const chatAge = useChatAge();
  const openId = useOpenAssistantChatId();
  const chatStatus = useChatStatus(openId);
  const [isHovered, setIsHovered] = useState(false);
  const groups = useChatGroups(
    list.map((chat) => ({
      id: chat.id,
      name: chat.title,
      detail: chatAge(chat),
      updatedAt: chat.updatedAt,
      ...chatStatus(chat),
    })),
    openId,
    isHovered,
  );

  return (
    <Nav.Root aria-label="Assistant">
      <Nav.Item render={<Link ref={newChat} to="/assistant/new" />}>
        <HugeiconsIcon icon={PencilEdit02Icon} />
        {newChatTitle}
      </Nav.Item>
      <div
        className="contents"
        onPointerEnter={() => setIsHovered(true)}
        onPointerLeave={() => setIsHovered(false)}
      >
        <SelectableList
          label="Chats"
          items={groups.chats}
          renderHeading={(chat, previous) => {
            const heading = groups.headingOf(chat, previous);
            return heading && <ChatGroupHeading {...heading} isFirst={!previous} />;
          }}
          renderItem={({ name, status, isEmphasized }) => ({
            content: (
              <>
                <ChatStatusMark status={status} />
                <span className={`truncate ${isEmphasized ? "font-semibold text-foreground" : ""}`}>
                  {name}
                </span>
              </>
            ),
          })}
          openId={openId}
          getLink={assistantChatLink}
          focusWhenEmpty={newChat}
          deletePrompt={deleteAssistantChatsPrompt}
        />
      </div>
    </Nav.Root>
  );
}

function ChatGroupHeading({ title, count, isFirst }: ChatHeading & { isFirst: boolean }) {
  return (
    <h2 className={`flex h-7 items-center gap-1 px-2 text-muted ${isFirst ? "" : "mt-4"}`}>
      {title}
      {count !== undefined && <span className="tabular-nums opacity-60">{count}</span>}
    </h2>
  );
}
