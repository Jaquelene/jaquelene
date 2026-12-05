import { useNavigate } from "@tanstack/react-router";
import { Schema } from "effect";
import type { Draft } from "#renderer/chats/drafts.ts";
import { createPreference } from "#renderer/preferences/preference.ts";

const imagePrompt = "Generate an image of ";

export const newChatDraft: Draft = {
  text: createPreference("assistant.newChatDraft", Schema.String, ""),
  imageIds: createPreference("assistant.newChatDraftImages", Schema.Array(Schema.String), []),
};

export function useStartImageChat() {
  const navigate = useNavigate();

  return (imageIds: readonly string[] = []) => {
    if (newChatDraft.text.get().trim() === "") newChatDraft.text.set(imagePrompt);
    newChatDraft.imageIds.set([...new Set([...newChatDraft.imageIds.get(), ...imageIds])]);
    void navigate({ to: "/assistant/new" });
  };
}
