import { toasts } from "@jaquelene/ui/toast";
import { Activity, useRef, useState } from "react";
import { flushSync } from "react-dom";
import type { ChatMessage } from "#bridge/chats.ts";
import { callBackend } from "#renderer/backend/client.ts";
import { ChatComposer } from "#renderer/chats/chat-composer.tsx";
import { createOpenChat, type OpenChat } from "#renderer/chats/chats.ts";
import type { ComposerHandle } from "#renderer/chats/composer.tsx";
import { deleteChatsPrompt } from "#renderer/chats/delete-chats-dialog.tsx";
import { DeleteMessagesDialog } from "#renderer/chats/delete-messages-dialog.tsx";
import { MessageActions } from "#renderer/chats/message-actions.tsx";
import { MessageEditor } from "#renderer/chats/message-editor.tsx";
import { Message } from "#renderer/chats/message.tsx";
import { Transcript } from "#renderer/chats/transcript.tsx";
import { createDeletePrompt } from "#renderer/items/delete-prompt.ts";
import { useModelSelection } from "#renderer/models/model-choice.ts";
import { type Store, useStore } from "#renderer/store.ts";

interface Props {
  loadedChat: OpenChat;
  draft: Store<string>;
}

export function ChatPage({ loadedChat, draft }: Props) {
  const chatId = loadedChat.chat.id;
  const [openChat] = useState(() => createOpenChat(chatId));
  const { chat, messages } = useStore(openChat) ?? loadedChat;
  const modelSelection = useModelSelection(chat.choice);
  const composer = useRef<ComposerHandle>(null);
  const [deletePrompt] = useState(() => createDeletePrompt("message"));
  const [editingId, setEditingId] = useState<string>();
  const editing = messages.find(({ id }) => id === editingId);
  const latest = messages.at(-1);
  const hasPrompt = messages.some(({ role }) => role === "user");
  const isReplying = latest?.status === "streaming";
  const choice = modelSelection.selected?.choice;

  const regenerate =
    choice &&
    (() => {
      composer.current?.focus();
      callBackend((backend) => backend.RegenerateReply({ chatId, choice })).catch(() =>
        toasts.add({ title: "Couldn’t regenerate the reply" }),
      );
    });

  function selectVersion(messageId: string) {
    callBackend((backend) => backend.SelectVersion({ chatId, messageId })).catch(() =>
      toasts.add({ title: "Couldn’t switch versions" }),
    );
  }

  function requestDelete(messageId: string) {
    const index = messages.findIndex(({ id }) => id === messageId);
    const focusComposer = () => {
      composer.current?.focus();
      return false;
    };

    if (index === 0) {
      deleteChatsPrompt.open([{ id: chatId, name: chat.title }], focusComposer);
    } else {
      const items = messages
        .slice(index)
        .map(({ id, role }) => ({ id, name: role === "user" ? "Your message" : "Reply" }));
      deletePrompt.open(items, focusComposer);
    }
  }

  function closeEditor() {
    flushSync(() => setEditingId(undefined));
    composer.current?.focus();
  }

  function renderMessage(message: ChatMessage) {
    const isDimmed = editing !== undefined && message !== editing;

    return (
      <div inert={isDimmed} className={`transition-opacity ${isDimmed ? "opacity-30" : ""}`}>
        <Message
          message={message}
          actions={
            !isReplying &&
            !editing && (
              <MessageActions
                message={message}
                canRegenerate={message === latest && hasPrompt}
                onEdit={setEditingId}
                onRegenerate={regenerate}
                onDelete={requestDelete}
                onSelectVersion={selectVersion}
              />
            )
          }
        />
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col">
      <Transcript messages={messages} isReplying={isReplying} renderMessage={renderMessage} />
      <Activity mode={editing ? "hidden" : "visible"}>
        <ChatComposer
          ref={composer}
          draft={draft}
          modelSelection={modelSelection}
          onSend={(message) =>
            callBackend((backend) => backend.SendMessage({ chatId, ...message }))
          }
          onStop={
            isReplying ? () => callBackend((backend) => backend.StopReply({ chatId })) : undefined
          }
        />
      </Activity>
      <DeleteMessagesDialog chatId={chatId} deletePrompt={deletePrompt} />
      {editing && <MessageEditor chatId={chatId} message={editing} onClose={closeEditor} />}
    </div>
  );
}
