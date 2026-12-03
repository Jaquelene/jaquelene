import ArrowExpand01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowExpand01Icon";
import Clock01Icon from "@hugeicons-pro/core-stroke-rounded/Clock01Icon";
import PencilEdit02Icon from "@hugeicons-pro/core-stroke-rounded/PencilEdit02Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Menu } from "@jaquelene/ui/menu";
import { ScrollArea } from "@jaquelene/ui/scroll-area";
import { TooltipButton } from "@jaquelene/ui/tooltip-button";
import { useNavigate } from "@tanstack/react-router";
import type { Ref } from "react";
import { agentChatLink, agentChats, newChatTitle } from "#renderer/agent/agent-chats.ts";
import { AgentConversation, useAgentChat } from "#renderer/agent/agent-conversation.tsx";
import { panelChatId } from "#renderer/agent/agent-panel-state.ts";
import type { SharedContext } from "#renderer/agent/shared-context.ts";
import type { Composer } from "#renderer/chats/composer/index.ts";
import { useStore } from "#renderer/store.ts";

interface Props {
  composer: Ref<Composer.Handle>;
  shared: SharedContext | undefined;
  autoFocus: boolean;
}

export function AgentPanel({ composer, shared, autoFocus }: Props) {
  const chatId = useStore(panelChatId);
  const conversation = useAgentChat(chatId);
  const navigate = useNavigate();

  return (
    <>
      <header className="flex h-11 shrink-0 items-center gap-1 border-b border-line pr-1.5 pl-3.5">
        <h2 className="min-w-0 flex-1 truncate font-medium">
          {conversation?.chat.title ?? newChatTitle}
        </h2>
        <AgentHistory />
        <TooltipButton
          label={newChatTitle}
          disabled={chatId === null}
          onClick={() => panelChatId.set(null)}
        >
          <HugeiconsIcon icon={PencilEdit02Icon} />
        </TooltipButton>
        <TooltipButton
          label="Open as page"
          onClick={() => void navigate(chatId ? agentChatLink(chatId) : { to: "/agent/new" })}
        >
          <HugeiconsIcon icon={ArrowExpand01Icon} />
        </TooltipButton>
      </header>
      <AgentConversation
        composer={composer}
        chatId={chatId}
        conversation={conversation}
        shared={shared}
        autoFocus={autoFocus}
        onStart={panelChatId.set}
      />
    </>
  );
}

function AgentHistory() {
  const chats = useStore(agentChats) ?? [];

  return (
    <Menu.Root>
      <Menu.Trigger
        disabled={chats.length === 0}
        render={
          <TooltipButton label="History">
            <HugeiconsIcon icon={Clock01Icon} />
          </TooltipButton>
        }
      />
      <Menu.Content align="end" className="max-w-80 p-0">
        <ScrollArea className="max-h-96" contentClassName="p-1">
          {chats.map(({ id, title }) => (
            <Menu.Item key={id} onClick={() => panelChatId.set(id)}>
              <span className="truncate">{title}</span>
            </Menu.Item>
          ))}
        </ScrollArea>
      </Menu.Content>
    </Menu.Root>
  );
}
