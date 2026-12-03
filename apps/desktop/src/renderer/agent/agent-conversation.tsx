import { ScrollArea } from "@jaquelene/ui/scroll-area";
import { type Ref, useMemo, useState } from "react";
import type { ChatMessage } from "#bridge/chats.ts";
import { ContextChip } from "#renderer/agent/context-chip.tsx";
import { useViewedContext } from "#renderer/agent/use-viewed-context.ts";
import { callBackend } from "#renderer/backend/client.ts";
import { ChatViewportContext } from "#renderer/chats/chat-viewport.ts";
import { createOpenChat, type OpenChat } from "#renderer/chats/chats.ts";
import { Composer, type ComposerHandle } from "#renderer/chats/composer.tsx";
import { Message } from "#renderer/chats/message.tsx";
import { Transcript } from "#renderer/chats/transcript.tsx";
import { useModelSelection } from "#renderer/models/model-choice.ts";
import { createStore, type ReadableStore, useStore } from "#renderer/store.ts";

const draft = createStore("");
const noChat = createStore<OpenChat | undefined>(undefined);

function renderMessage(message: ChatMessage) {
  return <Message message={message} />;
}

export function useAgentChat(chatId: string | null) {
  const openChat = useMemo<ReadableStore<OpenChat | undefined>>(
    () => (chatId ? createOpenChat(chatId) : noChat),
    [chatId],
  );
  return useStore(openChat);
}

interface Props {
  composer?: Ref<ComposerHandle>;
  chatId: string | null;
  conversation: OpenChat | undefined;
  onStart: (chatId: string) => void;
}

export function AgentConversation({ composer, chatId, conversation, onStart }: Props) {
  const messages = conversation?.messages ?? [];
  const isReplying = messages.at(-1)?.status === "streaming";
  const modelSelection = useModelSelection("agent");
  const viewed = useViewedContext();
  const [dismissedKey, setDismissedKey] = useState<string>();
  const shared = viewed?.key === dismissedKey ? undefined : viewed;
  const [viewport, setViewport] = useState<HTMLElement | null>(null);

  return (
    <ScrollArea
      ref={setViewport}
      className="min-h-0 flex-1"
      footer={
        <div className="chat-column pb-4">
          <Composer
            ref={composer}
            autoFocus
            draft={draft}
            modelSelection={modelSelection}
            tray={
              shared && (
                <ContextChip
                  context={shared.context}
                  name={shared.name}
                  onRemove={() => setDismissedKey(shared.key)}
                />
              )
            }
            onSend={async (message) => {
              const id = await callBackend((backend) =>
                backend.SendAgentMessage({ ...message, chatId, context: shared?.context ?? null }),
              );
              if (id !== chatId) onStart(id);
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
  );
}
