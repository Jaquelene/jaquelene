import { Schema } from "effect";
import { useMemo } from "react";
import { type ChatDisplay, defaultChatText } from "#renderer/chats/chat-display.tsx";
import { createPreference } from "#renderer/preferences/preference.ts";
import { useStore } from "#renderer/store.ts";

export const campaignShowThinking = createPreference("campaign.showThinking", Schema.Boolean, true);

export function useCampaignDisplay(): ChatDisplay {
  const showThinking = useStore(campaignShowThinking);
  return useMemo(() => ({ ...defaultChatText, showThinking }), [showThinking]);
}
