import { Schema } from "effect";
import { useMemo } from "react";
import type { ChatDisplay } from "#renderer/chats/chat-display.tsx";
import { createPreference } from "#renderer/preferences/preference.ts";
import { useStore } from "#renderer/store.ts";

export const campaignShowsThinking = createPreference(
  "campaign.showThinking",
  Schema.Boolean,
  true,
);

export function useCampaignDisplay(): ChatDisplay {
  const showThinking = useStore(campaignShowsThinking);
  return useMemo(() => ({ font: "serif", textSize: "default", showThinking }), [showThinking]);
}
