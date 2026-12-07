import { type Ref, Suspense, use } from "react";
import type { ChatMessage } from "#bridge/chats.ts";
import { ApprovalCard } from "#renderer/assistant/approval-card.tsx";
import { approvals } from "#renderer/assistant/approvals.ts";
import { assistantChats } from "#renderer/assistant/assistant-chats.ts";
import { useAssistantDisplay } from "#renderer/assistant/assistant-display.ts";
import { AttachmentChip } from "#renderer/assistant/attachment-chip.tsx";
import { type Attachment, attachmentKey } from "#renderer/assistant/attachment.ts";
import { newChatDraft } from "#renderer/assistant/new-chat-draft.ts";
import { callBackend } from "#renderer/backend/client.ts";
import { ChatDisplayScope } from "#renderer/chats/chat-display.tsx";
import { ChatScrollArea } from "#renderer/chats/chat-scroll-area.tsx";
import { liveChat, loadOlderMessages, type OpenChat } from "#renderer/chats/chats.ts";
import { Composer } from "#renderer/chats/composer/index.ts";
import { loadDraft } from "#renderer/chats/drafts.ts";
import { MessageComposer } from "#renderer/chats/message-composer/index.ts";
import { Message } from "#renderer/chats/message/index.ts";
import { Transcript } from "#renderer/chats/transcript.tsx";
import { useMarkRead } from "#renderer/chats/use-mark-read.ts";
import { useModelSelection } from "#renderer/models/model-choice.ts";
import { useRecordOpen } from "#renderer/statistics/chat-statistics.ts";
import { createStore, useStore } from "#renderer/store.ts";

const loadedNewChatDraft = Promise.resolve(newChatDraft);
const noChat = createStore<OpenChat | null | undefined>(undefined);

function renderMessage(message: ChatMessage) {
  return (
    <Message.Root message={message}>
      {message.role === "user" ? <Message.Prompt /> : <Message.Reply />}
      <Message.Actions>
        <Message.Copy />
        <Message.Time />
      </Message.Actions>
    </Message.Root>
  );
}

export function useAssistantChat(chatId: string | null) {
  return useStore(chatId ? liveChat(chatId) : noChat) ?? undefined;
}

interface Props {
  composer?: Ref<Composer.Handle>;
  chatId: string | null;
  conversation: OpenChat | undefined;
  attachment?: Attachment | undefined;
  onRemoveAttachment?: () => void;
  autoFocus?: boolean;
  onStart: (chatId: string) => void;
}

export function AssistantConversation({
  composer,
  chatId,
  conversation,
  attachment,
  onRemoveAttachment,
  autoFocus,
  onStart,
}: Props) {
  const messages = conversation?.messages ?? [];
  const isReplying = messages.at(-1)?.status === "streaming";
  const display = useAssistantDisplay();
  useRecordOpen(chatId);
  useMarkRead(chatId, assistantChats);

  return (
    <ChatDisplayScope display={display} className="flex min-h-0 flex-1 flex-col">
      <ChatScrollArea
        className="min-h-0 flex-1"
        footer={
          <div className="chat-column pb-4">
            <Suspense>
              <AssistantComposer
                composer={composer}
                chatId={chatId}
                isReplying={isReplying}
                attachment={attachment}
                onRemoveAttachment={onRemoveAttachment}
                autoFocus={autoFocus}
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
          onReachStart={chatId ? () => loadOlderMessages(chatId) : undefined}
        />
      </ChatScrollArea>
    </ChatDisplayScope>
  );
}

interface ComposerProps extends Pick<
  Props,
  "composer" | "chatId" | "attachment" | "onRemoveAttachment" | "autoFocus" | "onStart"
> {
  isReplying: boolean;
}

function AssistantComposer({
  composer,
  chatId,
  isReplying,
  attachment,
  onRemoveAttachment,
  autoFocus,
  onStart,
}: ComposerProps) {
  const draft = use(chatId ? loadDraft(chatId) : loadedNewChatDraft);
  const modelSelection = useModelSelection("assistant");
  const waiting = useStore(approvals)?.filter((pending) => pending.chatId === chatId) ?? [];
  const [approval] = waiting;

  return (
    <MessageComposer.Root
      ref={composer}
      draft={draft}
      modelSelection={modelSelection}
      onSend={async (message) => {
        await attachment?.persist?.();
        const id = await callBackend((backend) =>
          backend.MessageAssistant({
            ...message,
            chatId,
            attachment: attachment?.target ?? null,
          }),
        );
        if (id !== chatId) onStart(id);
      }}
      onStop={
        isReplying && chatId
          ? () => callBackend((backend) => backend.StopReply({ chatId }))
          : undefined
      }
    >
      <Composer.Tray contentKey={approval?.id ?? null}>
        {approval && <ApprovalCard approval={approval} others={waiting.length - 1} />}
      </Composer.Tray>
      <Composer.Shell
        contentKey={attachment ? attachmentKey(attachment.target) : null}
        header={
          attachment && <AttachmentChip attachment={attachment} onRemove={onRemoveAttachment} />
        }
      >
        <MessageComposer.Form>
          <MessageComposer.Images />
          <MessageComposer.Editor autoFocus={autoFocus} />
          <Composer.Actions>
            <MessageComposer.AttachImages />
            <MessageComposer.ModelPicker />
            <MessageComposer.Send />
          </Composer.Actions>
        </MessageComposer.Form>
      </Composer.Shell>
      <MessageComposer.Errors />
    </MessageComposer.Root>
  );
}
