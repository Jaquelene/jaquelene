import { useMemo } from "react";
import { displaySettings } from "#bridge/display.ts";
import type { ChatDisplay } from "#renderer/chats/chat-display.tsx";
import { settingStore } from "#renderer/settings/setting-store.ts";
import { useStore } from "#renderer/store.ts";

export const assistantFont = settingStore(displaySettings.assistantFont);
export const assistantTextSize = settingStore(displaySettings.assistantTextSize);
export const assistantShowThinking = settingStore(displaySettings.showThinking.assistant);

export function useAssistantDisplay(): ChatDisplay {
  const font = useStore(assistantFont);
  const textSize = useStore(assistantTextSize);
  const showThinking = useStore(assistantShowThinking);
  return useMemo(() => ({ font, textSize, showThinking }), [font, textSize, showThinking]);
}
