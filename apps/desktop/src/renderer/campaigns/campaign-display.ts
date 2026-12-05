import { useMemo } from "react";
import { defaultChatText, displaySettings } from "#bridge/display.ts";
import type { ChatDisplay } from "#renderer/chats/chat-display.tsx";
import type { CampaignSettings } from "#renderer/settings/campaign-settings.ts";
import { settingStore } from "#renderer/settings/setting-store.ts";
import { useStore } from "#renderer/store.ts";

export const campaignShowThinking = settingStore(displaySettings.showThinking.campaign);

export function useCampaignDisplay(settings: CampaignSettings): ChatDisplay {
  const showThinking = useStore(settings.showThinking);
  return useMemo(() => ({ ...defaultChatText, showThinking }), [showThinking]);
}
