import ArrowExpand01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowExpand01Icon";
import ArrowShrink01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowShrink01Icon";
import Cancel01Icon from "@hugeicons-pro/core-stroke-rounded/Cancel01Icon";
import Clock01Icon from "@hugeicons-pro/core-stroke-rounded/Clock01Icon";
import PencilEdit02Icon from "@hugeicons-pro/core-stroke-rounded/PencilEdit02Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Menu } from "@jaquelene/ui/menu";
import { ScrollArea } from "@jaquelene/ui/scroll-area";
import { TooltipButton } from "@jaquelene/ui/tooltip-button";
import { useMemo, useState } from "react";
import type { ChatMessage } from "#bridge/chats.ts";
import { agentChats } from "#renderer/agent/agent-chats.ts";
import {
  agentPanel,
  type AgentPanelState,
  changeAgentPanel,
} from "#renderer/agent/agent-panel-state.ts";
import { useViewedContext } from "#renderer/agent/use-viewed-context.ts";
import { callBackend } from "#renderer/backend/client.ts";
import { ChatViewportContext } from "#renderer/chats/chat-viewport.ts";
import { createOpenChat, type OpenChat } from "#renderer/chats/chats.ts";
import { Composer } from "#renderer/chats/composer.tsx";
import { Message } from "#renderer/chats/message.tsx";
import { Transcript } from "#renderer/chats/transcript.tsx";
import { useModelSelection } from "#renderer/models/model-choice.ts";
import { createStore, type ReadableStore, useStore } from "#renderer/store.ts";
import { escapeScope } from "#renderer/use-escape.ts";

const draft = createStore("");
const noChat = createStore<OpenChat | undefined>(undefined);
const untitled = "New chat";

function renderMessage(message: ChatMessage) {
  return <Message message={message} />;
}

export function AgentPanel() {
  const { isOpen, isExpanded, chatId } = useStore(agentPanel);
  return isOpen && <OpenAgentPanel isExpanded={isExpanded} chatId={chatId} />;
}

function OpenAgentPanel({ isExpanded, chatId }: Omit<AgentPanelState, "isOpen">) {
  const openChat = useMemo<ReadableStore<OpenChat | undefined>>(
    () => (chatId ? createOpenChat(chatId) : noChat),
    [chatId],
  );
  const conversation = useStore(openChat);
  const messages = conversation?.messages ?? [];
  const isReplying = messages.at(-1)?.status === "streaming";
  const modelSelection = useModelSelection("agent");
  const viewed = useViewedContext();
  const [dismissedKey, setDismissedKey] = useState<string>();
  const shared = viewed?.key === dismissedKey ? undefined : viewed;
  const [viewport, setViewport] = useState<HTMLElement | null>(null);

  return (
    <section
      {...escapeScope}
      aria-label="Agent"
      className={`surface-overlay absolute right-2 bottom-2 z-10 flex flex-col overflow-hidden rounded-xl ${isExpanded ? "top-13 left-2" : "h-[min(40rem,calc(100%-4rem))] w-96 max-w-[calc(100%-1rem)]"}`}
    >
      <header className="flex h-11 shrink-0 items-center gap-1 border-b border-line pr-1.5 pl-3.5">
        <h2 className="min-w-0 flex-1 truncate font-medium">
          {conversation?.chat.title ?? untitled}
        </h2>
        <AgentHistory />
        <TooltipButton
          label="New chat"
          disabled={chatId === null}
          onClick={() => changeAgentPanel({ chatId: null })}
        >
          <HugeiconsIcon icon={PencilEdit02Icon} />
        </TooltipButton>
        <TooltipButton
          label={isExpanded ? "Shrink" : "Expand"}
          onClick={() => changeAgentPanel({ isExpanded: !isExpanded })}
        >
          <HugeiconsIcon icon={isExpanded ? ArrowShrink01Icon : ArrowExpand01Icon} />
        </TooltipButton>
        <TooltipButton label="Close" onClick={() => changeAgentPanel({ isOpen: false })}>
          <HugeiconsIcon icon={Cancel01Icon} />
        </TooltipButton>
      </header>
      <ScrollArea
        ref={setViewport}
        className="min-h-0 flex-1"
        footer={
          <div className="grid gap-2 p-3">
            {shared && (
              <span className="flex w-fit max-w-full items-center gap-1 rounded-lg bg-fill py-0.5 pr-0.5 pl-2 text-muted">
                <span className="truncate">{shared.name}</span>
                <TooltipButton
                  label={`Don’t share ${shared.name}`}
                  className="size-5 [&_svg]:size-3"
                  onClick={() => setDismissedKey(shared.key)}
                >
                  <HugeiconsIcon icon={Cancel01Icon} />
                </TooltipButton>
              </span>
            )}
            <Composer
              autoFocus
              draft={draft}
              modelSelection={modelSelection}
              onSend={async (message) => {
                const id = await callBackend((backend) =>
                  backend.SendAgentMessage({
                    ...message,
                    chatId,
                    context: shared?.context ?? null,
                  }),
                );
                changeAgentPanel({ chatId: id });
              }}
              onStop={
                isReplying && chatId
                  ? () => callBackend((backend) => backend.StopReply({ chatId }))
                  : undefined
              }
            />
          </div>
        }
      >
        {viewport && (
          <ChatViewportContext value={viewport}>
            <Transcript
              key={chatId}
              messages={messages}
              isReplying={isReplying}
              renderMessage={renderMessage}
            />
          </ChatViewportContext>
        )}
      </ScrollArea>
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
