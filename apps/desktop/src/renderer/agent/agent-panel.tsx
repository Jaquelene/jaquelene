import ArrowExpand01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowExpand01Icon";
import Cancel01Icon from "@hugeicons-pro/core-stroke-rounded/Cancel01Icon";
import Clock01Icon from "@hugeicons-pro/core-stroke-rounded/Clock01Icon";
import PencilEdit02Icon from "@hugeicons-pro/core-stroke-rounded/PencilEdit02Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { escapeShortcut } from "@jaquelene/ui/keyboard";
import { Menu } from "@jaquelene/ui/menu";
import { TooltipButton } from "@jaquelene/ui/tooltip-button";
import { useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { agentChats, newChatTitle } from "#renderer/agent/agent-chats.ts";
import { AgentConversation, useAgentChat } from "#renderer/agent/agent-conversation.tsx";
import { agentPanel, changeAgentPanel } from "#renderer/agent/agent-panel-state.ts";
import type { ComposerHandle } from "#renderer/chats/composer.tsx";
import { useStore } from "#renderer/store.ts";
import { useShortcut } from "#renderer/use-shortcut.ts";

export function AgentPanel() {
  const { isOpen } = useStore(agentPanel);
  const [hasOpened, setHasOpened] = useState(isOpen);
  if (isOpen && !hasOpened) setHasOpened(true);
  return hasOpened && <FloatingAgent isOpen={isOpen} />;
}

function FloatingAgent({ isOpen }: { isOpen: boolean }) {
  const { chatId } = useStore(agentPanel);
  const conversation = useAgentChat(chatId);
  const composer = useRef<ComposerHandle>(null);
  const navigate = useNavigate();

  const isReplying = conversation?.messages.at(-1)?.status === "streaming";
  const escapeScope = useRef<HTMLElement>(null);
  useShortcut(
    escapeShortcut,
    () => {
      if (!isReplying) changeAgentPanel({ isOpen: false });
    },
    { scope: escapeScope },
  );

  useEffect(() => {
    if (isOpen) composer.current?.focus();
  }, [isOpen]);

  function openAsPage() {
    changeAgentPanel({ isOpen: false });
    void navigate(chatId ? { to: "/agent/$chatId", params: { chatId } } : { to: "/agent" });
  }

  return (
    <section
      ref={escapeScope}
      role="dialog"
      aria-label="Agent"
      inert={!isOpen}
      data-closed={isOpen ? undefined : ""}
      className="surface-overlay absolute right-2 bottom-10 z-10 flex h-[min(40rem,calc(100%-6rem))] w-96 max-w-[calc(100%-1rem)] origin-bottom-right flex-col overflow-hidden rounded-xl transition-[opacity,scale,display] transition-discrete duration-150 ease-out starting:scale-95 starting:opacity-0 data-closed:hidden data-closed:scale-95 data-closed:opacity-0"
    >
      <header className="flex h-11 shrink-0 items-center gap-1 border-b border-line pr-1.5 pl-3.5">
        <h2 className="min-w-0 flex-1 truncate font-medium">
          {conversation?.chat.title ?? newChatTitle}
        </h2>
        <AgentHistory />
        <TooltipButton
          label={newChatTitle}
          disabled={chatId === null}
          onClick={() => changeAgentPanel({ chatId: null })}
        >
          <HugeiconsIcon icon={PencilEdit02Icon} />
        </TooltipButton>
        <TooltipButton label="Open as page" onClick={openAsPage}>
          <HugeiconsIcon icon={ArrowExpand01Icon} />
        </TooltipButton>
        <TooltipButton label="Close" onClick={() => changeAgentPanel({ isOpen: false })}>
          <HugeiconsIcon icon={Cancel01Icon} />
        </TooltipButton>
      </header>
      <AgentConversation
        composer={composer}
        chatId={chatId}
        conversation={conversation}
        onStart={(id) => changeAgentPanel({ chatId: id })}
      />
    </section>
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
      <Menu.Content align="end" className="max-h-96 max-w-80 overflow-y-auto">
        {chats.map(({ id, title }) => (
          <Menu.Item key={id} onClick={() => changeAgentPanel({ chatId: id })}>
            <span className="truncate">{title}</span>
          </Menu.Item>
        ))}
      </Menu.Content>
    </Menu.Root>
  );
}
