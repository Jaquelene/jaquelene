import { Button } from "@jaquelene/ui/button";
import { toasts } from "@jaquelene/ui/toast";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import type { CampaignPreview, CampaignSetup } from "#bridge/campaigns.ts";
import { getNoteName } from "#bridge/notes.ts";
import { callBackend } from "#renderer/backend/client.ts";
import {
  campaignDraft,
  chooseNote,
  emptyCampaignDraft,
} from "#renderer/campaigns/campaign-draft.ts";
import { NoteExcerpt } from "#renderer/campaigns/note-excerpt.tsx";
import { OpeningScene } from "#renderer/campaigns/opening-scene.tsx";
import { SetupCard } from "#renderer/campaigns/setup-card.tsx";
import { useCampaignPreview } from "#renderer/campaigns/use-campaign-preview.ts";
import { ChatFooter } from "#renderer/chats/chat-footer.tsx";
import { ChatLayout } from "#renderer/chats/chat-layout.tsx";
import { formatTokens } from "#renderer/format-tokens.ts";
import { RenameButton } from "#renderer/items/rename-button.tsx";
import { notes, saveNotes } from "#renderer/notes/notes.ts";
import { useStore } from "#renderer/store.ts";

const charactersPerToken = 4;

const slots = [
  { key: "instructionsId", label: "Instructions", description: "How the model should write" },
  {
    key: "scenarioId",
    label: "Scenario",
    description: "The world, its people and what’s going on",
  },
  { key: "firstSceneId", label: "First scene", description: "How the story opens" },
] as const;

function formatPreview({ noteCount, characterCount }: CampaignPreview) {
  if (noteCount === 0) return "No notes included";
  const tokens = formatTokens(Math.ceil(characterCount / charactersPerToken));
  return `${noteCount} ${noteCount === 1 ? "note" : "notes"} · about ${tokens} tokens`;
}

export function NewCampaignPage({ setups }: { setups: readonly CampaignSetup[] }) {
  const navigate = useNavigate();
  const draft = useStore(campaignDraft);
  const allNotes = useStore(notes) ?? [];
  const [isStarting, setIsStarting] = useState(false);

  const findNote = (noteId: string | null) => allNotes.find(({ id }) => id === noteId);
  const scenario = findNote(draft.scenarioId);
  const setup: CampaignSetup = {
    scenarioId: scenario?.id ?? null,
    firstSceneId: findNote(draft.firstSceneId)?.id ?? null,
    instructionsId: findNote(draft.instructionsId)?.id ?? null,
  };
  const chosenIds = Object.values(setup);
  const name = draft.title || (scenario && getNoteName(scenario));
  const title = name || "Untitled campaign";
  const preview = useCampaignPreview(setup);

  async function start() {
    setIsStarting(true);
    try {
      await saveNotes();
      const { id: campaignId } = await callBackend((backend) =>
        backend.StartCampaign({ ...setup, title }),
      );
      await navigate({
        to: "/campaigns/$campaignId",
        params: { campaignId },
        viewTransition: { types: ["begin"] },
      });
      campaignDraft.set(emptyCampaignDraft);
    } catch {
      setIsStarting(false);
      toasts.add({ title: "Couldn’t start the campaign. Try again." });
    }
  }

  const cards = slots.map(({ key, ...slot }) => {
    const selected = findNote(setup[key]);
    return (
      <SetupCard
        key={key}
        {...slot}
        selected={selected}
        notes={allNotes.filter(({ id }) => id === setup[key] || !chosenIds.includes(id))}
        usedIds={new Set(setups.map((saved) => saved[key]))}
        onSelect={(noteId) =>
          campaignDraft.set(chooseNote({ ...campaignDraft.get(), ...setup }, key, noteId, setups))
        }
      >
        {selected && key !== "firstSceneId" && <NoteExcerpt noteId={selected.id} />}
      </SetupCard>
    );
  });

  return (
    <div className="story-glow h-full">
      <ChatLayout
        isPanelOpen
        renderPanel={(fits) =>
          fits && (
            <aside data-entrance="panel" aria-label="Setup" className="chat-cards">
              {cards}
            </aside>
          )
        }
        footer={
          <ChatFooter>
            <div className="chat-box flex items-center justify-between gap-4">
              <p className="pl-1 text-muted">{preview && formatPreview(preview)}</p>
              <Button variant="primary" disabled={isStarting} onClick={() => void start()}>
                Begin
              </Button>
            </div>
          </ChatFooter>
        }
      >
        {(panelFits) => (
          <div className="chat-column select-text">
            <div className="mx-chat-gutter grid grid-cols-1 gap-6 py-8">
              {!panelFits && (
                <aside aria-label="Setup" className="grid w-full grid-cols-1 gap-2">
                  {cards}
                </aside>
              )}
              <RenameButton
                className={`-mx-3.5 h-auto max-w-full justify-self-start px-3.5 py-1 text-left story-title wrap-anywhere ${name ? "" : "text-muted"}`}
                noun="campaign"
                name={title}
                onRename={(newTitle) => campaignDraft.set({ ...draft, title: newTitle })}
              />
              {setup.firstSceneId ? (
                <OpeningScene key={setup.firstSceneId} noteId={setup.firstSceneId} />
              ) : (
                <p className="chat-text text-muted">
                  Choose a first scene, or begin with a blank page.
                </p>
              )}
            </div>
          </div>
        )}
      </ChatLayout>
    </div>
  );
}
