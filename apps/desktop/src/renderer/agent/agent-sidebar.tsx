import PencilEdit02Icon from "@hugeicons-pro/core-stroke-rounded/PencilEdit02Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Nav } from "@jaquelene/ui/nav";
import { Link, linkOptions } from "@tanstack/react-router";
import { useRef } from "react";
import { agentChats, newChatTitle } from "#renderer/agent/agent-chats.ts";
import { deleteAgentChatsPrompt } from "#renderer/agent/delete-agent-chats-dialog.tsx";
import { useOpenAgentChatId } from "#renderer/agent/use-open-agent-chat-id.ts";
import { BackLink } from "#renderer/app-shell/back-link.tsx";
import { SelectableList } from "#renderer/items/selectable-list.tsx";
import { useStore } from "#renderer/store.ts";

function getLink(chatId: string) {
  return linkOptions({ to: "/agent/$chatId", params: { chatId } });
}

export function AgentSidebar() {
  const newChat = useRef<HTMLAnchorElement>(null);
  const list = useStore(agentChats) ?? [];

  return (
    <Nav.Root aria-label="Agent">
      <BackLink />
      <Nav.Item render={<Link ref={newChat} to="/agent/new" />}>
        <HugeiconsIcon icon={PencilEdit02Icon} />
        {newChatTitle}
      </Nav.Item>
      <SelectableList
        label="Chats"
        items={list.map(({ id, title }) => ({ id, name: title }))}
        openId={useOpenAgentChatId()}
        getLink={getLink}
        focusWhenEmpty={newChat}
        deletePrompt={deleteAgentChatsPrompt}
      />
    </Nav.Root>
  );
}
