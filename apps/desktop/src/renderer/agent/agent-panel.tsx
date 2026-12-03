import ArrowExpand01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowExpand01Icon";
import PencilEdit02Icon from "@hugeicons-pro/core-stroke-rounded/PencilEdit02Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { TooltipButton } from "@jaquelene/ui/tooltip-button";
import { useNavigate } from "@tanstack/react-router";
import { memo, type Ref, useState } from "react";
import type { Chat } from "#bridge/chats.ts";
import { agentChatLink } from "#renderer/agent/agent-chats.ts";
import { AgentConversation, useAgentChat } from "#renderer/agent/agent-conversation.tsx";
import type { Attachment } from "#renderer/agent/attachment.ts";
import { createLiveValue } from "#renderer/backend/live-value.ts";
import type { Composer } from "#renderer/chats/composer/index.ts";
import { useStore } from "#renderer/store.ts";

interface Props {
  composer: Ref<Composer.Handle>;
  attachment: Attachment;
  autoFocus: boolean;
}

export const AgentPanel = memo(function AgentPanel({ composer, attachment, autoFocus }: Props) {
  const navigate = useNavigate();
  const [watchedThreads] = useState(() =>
    createLiveValue((backend) => backend.WatchAgentThreads({ attachment: attachment.target })),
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

  return (
    <>
      {conversation && (
        <header className="flex h-11 shrink-0 items-center gap-1 border-b border-line pr-1.5 pl-3.5">
          <h2 className="min-w-0 flex-1 truncate font-medium">{conversation.chat.title}</h2>
          <TooltipButton label="Start over" onClick={() => setPicked(null)}>
            <HugeiconsIcon icon={PencilEdit02Icon} />
          </TooltipButton>
          <TooltipButton
            label="Open as page"
            onClick={() => void navigate(agentChatLink(conversation.chat.id))}
          >
            <HugeiconsIcon icon={ArrowExpand01Icon} />
          </TooltipButton>
        </header>
      )}
      {threads && (
        <AgentConversation
          composer={composer}
          chatId={chatId}
          conversation={conversation}
          attachment={attachment}
          autoFocus={autoFocus}
          onStart={setPicked}
        />
      )}
    </>
  );
});
