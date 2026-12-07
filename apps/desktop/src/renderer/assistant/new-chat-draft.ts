import { useNavigate } from "@tanstack/react-router";
import { Schema } from "effect";
import { AssistantAttachment } from "#bridge/assistant.ts";
import { artworkSpecs, getScenarioTitle } from "#bridge/scenarios.ts";
import type { Attachment } from "#renderer/assistant/attachment.ts";
import type { Draft } from "#renderer/chats/drafts.ts";
import { createPreference } from "#renderer/preferences/preference.ts";
import { scenarioIcon } from "#renderer/scenarios/scenario-icon.ts";
import { scenarios } from "#renderer/scenarios/scenarios.ts";
import { useStore } from "#renderer/store.ts";

const imagePromptStart = "Generate an image of ";

export const newChatDraft: Draft = {
  text: createPreference("assistant.newChatDraft", Schema.String, ""),
  imageIds: createPreference("assistant.newChatDraftImages", Schema.Array(Schema.String), []),
};

export const newChatAttachment = createPreference(
  "assistant.newChatAttachment",
  Schema.NullOr(AssistantAttachment),
  null,
);

export function useNewChatAttachment(): Attachment | undefined {
  const target = useStore(newChatAttachment);
  const list = useStore(scenarios);
  if (target?._tag !== "ScenarioArtwork") return undefined;
  const scenario = list?.find(({ id }) => id === target.scenarioId);
  return (
    scenario && {
      target,
      name: `${artworkSpecs[target.slot].label} of ${getScenarioTitle(scenario)}`,
      icon: scenarioIcon,
    }
  );
}

export function useStartImageChat() {
  const navigate = useNavigate();

  return (imageIds: readonly string[] = [], attachment: AssistantAttachment | null = null) => {
    if (newChatDraft.text.get().trim() === "") newChatDraft.text.set(imagePromptStart);
    newChatDraft.imageIds.set([...new Set([...newChatDraft.imageIds.get(), ...imageIds])]);
    newChatAttachment.set(attachment);
    void navigate({ to: "/assistant/new" });
  };
}
