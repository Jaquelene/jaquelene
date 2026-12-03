import PencilEdit02Icon from "@hugeicons-pro/core-stroke-rounded/PencilEdit02Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Nav } from "@jaquelene/ui/nav";
import { Link } from "@tanstack/react-router";
import { useRef } from "react";
import { agentChatLink, agentChats, newChatTitle } from "#renderer/agent/agent-chats.ts";
import { deleteAgentChatsPrompt } from "#renderer/agent/delete-agent-chats-dialog.tsx";
import { useOpenAgentChatId } from "#renderer/agent/use-open-agent-chat-id.ts";
import { BackLink } from "#renderer/app-shell/back-link.tsx";
import { replyingChatIds } from "#renderer/chats/chats.ts";
import { formatAge } from "#renderer/format-time.ts";
import { SelectableList } from "#renderer/items/selectable-list.tsx";
import { minuteClock } from "#renderer/minute-clock.ts";
import { useStore } from "#renderer/store.ts";

export function AgentSidebar() {
  const newChat = useRef<HTMLAnchorElement>(null);
  const list = useStore(agentChats) ?? [];
  const now = useStore(minuteClock);
  const replying = useStore(replyingChatIds) ?? [];

  return (
    <Nav.Root aria-label="Agent">
      <BackLink />
      <Nav.Item render={<Link ref={newChat} to="/agent/new" />}>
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
        openId={useOpenAgentChatId()}
        getLink={agentChatLink}
        focusWhenEmpty={newChat}
        deletePrompt={deleteAgentChatsPrompt}
      />
    </Nav.Root>
  );
}
