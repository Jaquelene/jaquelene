import { toasts } from "@jaquelene/ui/toast";
import { Activity, useRef, useState } from "react";
import { flushSync } from "react-dom";
import type { ChatMessage } from "#bridge/chats.ts";
import { callBackend } from "#renderer/backend/client.ts";
import { ChatComposer } from "#renderer/chats/chat-composer.tsx";
import { createOpenChat, type OpenChat } from "#renderer/chats/chats.ts";
import type { ComposerHandle } from "#renderer/chats/composer.tsx";
import { MessageActions } from "#renderer/chats/message-actions.tsx";
import { MessageEditor } from "#renderer/chats/message-editor.tsx";
import { Message } from "#renderer/chats/message.tsx";
import { Transcript } from "#renderer/chats/transcript.tsx";
import { useModelSelection } from "#renderer/models/model-choice.ts";
import { useStore } from "#renderer/store.ts";

export function ChatPage({ loadedChat }: { loadedChat: OpenChat }) {
  const chatId = loadedChat.chat.id;
  const [openChat] = useState(() => createOpenChat(chatId));
  const { chat, messages } = useStore(openChat) ?? loadedChat;
  const modelSelection = useModelSelection(chat.choice);
  const composer = useRef<ComposerHandle>(null);
  const [editing, setEditing] = useState<ChatMessage>();
  const latest = messages.at(-1);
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

  function closeEditor() {
    flushSync(() => setEditing(undefined));
    composer.current?.focus();
  }

  function renderMessage(message: ChatMessage) {
    return (
      <>
        <div
          className={`absolute inset-y-0 w-0.5 rounded-full bg-accent transition-opacity ${message.role === "user" ? "-right-3" : "-left-3"} ${message.id === editing?.id ? "" : "opacity-0"}`}
        />
        <Message key={message.id} message={message} />
        {!isReplying && !editing && (
          <MessageActions
            message={message}
            isLatest={message === latest}
            onEdit={setEditing}
            onRegenerate={regenerate}
            onSelectVersion={selectVersion}
          />
        )}
      </>
    );
  }

  return (
    <div className="flex h-full flex-col">
      <Transcript messages={messages} isReplying={isReplying} renderMessage={renderMessage} />
      <Activity mode={editing ? "hidden" : "visible"}>
        <ChatComposer
          ref={composer}
          modelSelection={modelSelection}
          onSend={(message) =>
            callBackend((backend) => backend.SendMessage({ chatId, ...message }))
          }
          onStop={
            isReplying ? () => callBackend((backend) => backend.StopReply({ chatId })) : undefined
          }
        />
      </Activity>
      {editing && <MessageEditor chatId={chatId} message={editing} onClose={closeEditor} />}
    </div>
  );
}
