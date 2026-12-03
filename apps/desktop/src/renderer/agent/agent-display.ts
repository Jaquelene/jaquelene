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

export const agentFont = createPreference("agent.font", ChatFont, defaultChatText.font);
export const agentTextSize = createPreference(
  "agent.textSize",
  ChatTextSize,
  defaultChatText.textSize,
);
export const agentShowThinking = createPreference("agent.showThinking", Schema.Boolean, true);

export function useAgentDisplay(): ChatDisplay {
  const font = useStore(agentFont);
  const textSize = useStore(agentTextSize);
  const showThinking = useStore(agentShowThinking);
  return useMemo(() => ({ font, textSize, showThinking }), [font, textSize, showThinking]);
}
