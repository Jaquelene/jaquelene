import ArrowExpand01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowExpand01Icon";
import Clock01Icon from "@hugeicons-pro/core-stroke-rounded/Clock01Icon";
import PencilEdit02Icon from "@hugeicons-pro/core-stroke-rounded/PencilEdit02Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Menu } from "@jaquelene/ui/menu";
import { ScrollArea } from "@jaquelene/ui/scroll-area";
import { TooltipButton } from "@jaquelene/ui/tooltip-button";
import { useNavigate } from "@tanstack/react-router";
import { memo, type Ref, useState } from "react";
import type { Chat } from "#bridge/chats.ts";
import { agentChatLink } from "#renderer/agent/agent-chats.ts";
import { AgentConversation, useAgentChat } from "#renderer/agent/agent-conversation.tsx";
import type { SharedContext } from "#renderer/agent/shared-context.ts";
import { createLiveValue } from "#renderer/backend/live-value.ts";
import type { Composer } from "#renderer/chats/composer/index.ts";
import { useStore } from "#renderer/store.ts";

interface Props {
  composer: Ref<Composer.Handle>;
  shared: SharedContext;
  autoFocus: boolean;
}

export const AgentPanel = memo(function AgentPanel({ composer, shared, autoFocus }: Props) {
  const navigate = useNavigate();
  const [watchedThreads] = useState(() =>
    createLiveValue((backend) => backend.WatchAgentThreads({ context: shared.context })),
  );
  const threads = useStore(watchedThreads);
  const [picked, setPicked] = useState<string | null>();
  const [knownThreads, setKnownThreads] = useState(threads);
  if (threads !== knownThreads) {
    setKnownThreads(threads);
    const isGone = (list: readonly Chat[] | undefined) => !list?.some(({ id }) => id === picked);
    if (picked && !isGone(knownThreads) && isGone(threads)) setPicked(undefined);
  }
  const chatId = picked === undefined ? (threads?.[0]?.id ?? null) : picked;
  const conversation = useAgentChat(chatId);
  const earlier = threads?.filter(({ id }) => id !== chatId) ?? [];

  return (
    <>
      <header className="flex h-11 shrink-0 items-center justify-end gap-1 border-b border-line px-1.5">
        <Menu.Root>
          <Menu.Trigger
            disabled={earlier.length === 0}
            render={
              <TooltipButton label="History">
                <HugeiconsIcon icon={Clock01Icon} />
              </TooltipButton>
            }
          />
          <Menu.Content align="end" className="max-w-80 p-0">
            <ScrollArea className="max-h-96" contentClassName="p-1">
              {earlier.map(({ id, title }) => (
                <Menu.Item key={id} onClick={() => setPicked(id)}>
                  <span className="truncate">{title}</span>
                </Menu.Item>
              ))}
            </ScrollArea>
          </Menu.Content>
        </Menu.Root>
        <TooltipButton
          label="Start over"
          disabled={chatId === null}
          onClick={() => setPicked(null)}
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
      {threads && (
        <AgentConversation
          composer={composer}
          chatId={chatId}
          conversation={conversation}
          shared={shared}
          autoFocus={autoFocus}
          onStart={setPicked}
        />
      )}
    </>
  );
});
