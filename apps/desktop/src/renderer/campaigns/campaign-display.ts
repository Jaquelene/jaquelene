import { useMemo } from "react";
import { defaultChatText, displaySettings } from "#bridge/display.ts";
import type { ChatDisplay } from "#renderer/chats/chat-display.tsx";
import { useSetting } from "#renderer/settings/settings-scope.tsx";

export function useCampaignDisplay(): ChatDisplay {
  const showThinking = useSetting(displaySettings.showThinking.campaign).value;
  return useMemo(() => ({ ...defaultChatText, showThinking }), [showThinking]);
}
