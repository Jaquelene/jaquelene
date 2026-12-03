import { Schema } from "effect";
import { type Ref, Suspense, use, useMemo, useState } from "react";
import type { ChatMessage } from "#bridge/chats.ts";
import { useAgentDisplay } from "#renderer/agent/agent-display.ts";
import { ApprovalCard } from "#renderer/agent/approval-card.tsx";
import { approvals } from "#renderer/agent/approvals.ts";
import { ContextChip } from "#renderer/agent/context-chip.tsx";
import { useViewedContext } from "#renderer/agent/use-viewed-context.ts";
import { callBackend } from "#renderer/backend/client.ts";
import { ChatDisplayScope } from "#renderer/chats/chat-display.tsx";
import { ChatScrollArea } from "#renderer/chats/chat-scroll-area.tsx";
import { createOpenChat, type OpenChat } from "#renderer/chats/chats.ts";
import { Composer } from "#renderer/chats/composer/index.ts";
import { loadDraft } from "#renderer/chats/drafts.ts";
import { MessageComposer } from "#renderer/chats/message-composer/index.ts";
import { Message } from "#renderer/chats/message/index.ts";
import { Transcript } from "#renderer/chats/transcript.tsx";
import { useModelSelection } from "#renderer/models/model-choice.ts";
import { createPreference } from "#renderer/preferences/preference.ts";
import { createStore, type ReadableStore, useStore } from "#renderer/store.ts";

const newChatDraft = Promise.resolve(createPreference("agent.newChatDraft", Schema.String, ""));
const noChat = createStore<OpenChat | undefined>(undefined);

function renderMessage(message: ChatMessage) {
  return (
    <Message.Root message={message}>
      {message.role === "user" ? <Message.Prompt /> : <Message.Reply />}
    </Message.Root>
  );
}

export function useAgentChat(chatId: string | null) {
  const openChat = useMemo<ReadableStore<OpenChat | undefined>>(
    () => (chatId ? createOpenChat(chatId) : noChat),
    [chatId],
  );
  return useStore(openChat);
}

interface Props {
  composer?: Ref<Composer.Handle>;
  chatId: string | null;
  conversation: OpenChat | undefined;
  onStart: (chatId: string) => void;
}

export function AgentConversation({ composer, chatId, conversation, onStart }: Props) {
  const messages = conversation?.messages ?? [];
  const isReplying = messages.at(-1)?.status === "streaming";
  const display = useAgentDisplay();

  return (
    <ChatDisplayScope display={display} className="flex min-h-0 flex-1 flex-col">
      <ChatScrollArea
        className="min-h-0 flex-1"
        footer={
          <div className="chat-column pb-4">
            <Suspense>
              <AgentComposer
                composer={composer}
                chatId={chatId}
                isReplying={isReplying}
                onStart={onStart}
              />
            </Suspense>
          </div>
        }
      >
        <Transcript
          key={chatId}
          messages={messages}
          isReplying={isReplying}
          renderMessage={renderMessage}
        />
      </ChatScrollArea>
    </ChatDisplayScope>
  );
}

interface ComposerProps extends Pick<Props, "composer" | "chatId" | "onStart"> {
  isReplying: boolean;
}

function AgentComposer({ composer, chatId, isReplying, onStart }: ComposerProps) {
  const draft = use(chatId ? loadDraft(chatId) : newChatDraft);
  const modelSelection = useModelSelection("agent");
  const viewed = useViewedContext();
  const [dismissedKey, setDismissedKey] = useState<string>();
  const shared = viewed?.key === dismissedKey ? undefined : viewed;
  const waiting = useStore(approvals)?.filter((pending) => pending.chatId === chatId) ?? [];
  const [approval] = waiting;

  return (
    <MessageComposer.Root
      ref={composer}
      draft={draft}
      modelSelection={modelSelection}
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
    >
      <Composer.Tray contentKey={approval?.id ?? shared?.key ?? null}>
        {approval ? (
          <ApprovalCard approval={approval} others={waiting.length - 1} />
        ) : (
          shared && (
            <ContextChip
              context={shared.context}
              name={shared.name}
              onRemove={() => setDismissedKey(shared.key)}
            />
          )
        )}
      </Composer.Tray>
      <Composer.Form>
        <MessageComposer.Editor autoFocus />
        <Composer.Actions>
          <MessageComposer.ModelPicker />
          <MessageComposer.Send />
        </Composer.Actions>
      </Composer.Form>
      <MessageComposer.Errors />
    </MessageComposer.Root>
  );
}
