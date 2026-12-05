import { useMemo } from "react";
import { displaySettings } from "#bridge/display.ts";
import type { ChatDisplay } from "#renderer/chats/chat-display.tsx";
import { useSetting } from "#renderer/settings/settings-scope.tsx";

export function useAssistantDisplay(): ChatDisplay {
  const font = useSetting(displaySettings.assistantFont).value;
  const textSize = useSetting(displaySettings.assistantTextSize).value;
  const showThinking = useSetting(displaySettings.showThinking.assistant).value;
  return useMemo(() => ({ font, textSize, showThinking }), [font, textSize, showThinking]);
}
