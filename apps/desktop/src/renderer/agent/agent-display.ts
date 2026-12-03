import { Schema } from "effect";
import { useMemo } from "react";
import { type ChatDisplay, ChatFont, ChatTextSize } from "#renderer/chats/chat-display.tsx";
import { createPreference } from "#renderer/preferences/preference.ts";
import { useStore } from "#renderer/store.ts";

export const agentFont = createPreference("agent.font", ChatFont, "serif");
export const agentTextSize = createPreference("agent.textSize", ChatTextSize, "default");
export const agentShowsThinking = createPreference("agent.showThinking", Schema.Boolean, true);

export function useAgentDisplay(): ChatDisplay {
  const font = useStore(agentFont);
  const textSize = useStore(agentTextSize);
  const showThinking = useStore(agentShowsThinking);
  return useMemo(() => ({ font, textSize, showThinking }), [font, textSize, showThinking]);
}
