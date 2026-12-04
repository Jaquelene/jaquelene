import { Schema } from "effect";
import { useMemo } from "react";
import {
  type ChatDisplay,
  ChatFont,
  ChatTextSize,
  defaultChatText,
} from "#renderer/chats/chat-display.tsx";
import { createPreference } from "#renderer/preferences/preference.ts";
import { useStore } from "#renderer/store.ts";

export const assistantFont = createPreference("assistant.font", ChatFont, defaultChatText.font);
export const assistantTextSize = createPreference(
  "assistant.textSize",
  ChatTextSize,
  defaultChatText.textSize,
);
export const assistantShowThinking = createPreference(
  "assistant.showThinking",
  Schema.Boolean,
  true,
);

export function useAssistantDisplay(): ChatDisplay {
  const font = useStore(assistantFont);
  const textSize = useStore(assistantTextSize);
  const showThinking = useStore(assistantShowThinking);
  return useMemo(() => ({ font, textSize, showThinking }), [font, textSize, showThinking]);
}
