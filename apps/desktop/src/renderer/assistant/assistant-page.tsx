import { useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { assistantChatLink } from "#renderer/assistant/assistant-chats.ts";
import {
  AssistantConversation,
  useAssistantChat,
} from "#renderer/assistant/assistant-conversation.tsx";
import { newChatAttachment, useNewChatAttachment } from "#renderer/assistant/new-chat-draft.ts";
import type { OpenChat } from "#renderer/chats/chats.ts";
import { rememberVisit } from "#renderer/visits.ts";

export function AssistantPage({ loadedChat }: { loadedChat?: OpenChat }) {
  const chatId = loadedChat?.chat.id ?? null;
  const conversation = useAssistantChat(chatId) ?? loadedChat;
  const navigate = useNavigate();
  const attachment = useNewChatAttachment();

  useEffect(() => {
    if (chatId) rememberVisit(chatId);
  }, [chatId]);

  return (
    <div className="flex h-full flex-col">
      <AssistantConversation
        chatId={chatId}
        conversation={conversation}
        attachment={chatId ? undefined : attachment}
        onRemoveAttachment={() => newChatAttachment.set(null)}
        autoFocus
        onStart={(id) => {
          newChatAttachment.set(null);
          void navigate(assistantChatLink(id));
        }}
      />
    </div>
  );
}
