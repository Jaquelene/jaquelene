import { Button } from "@jaquelene/ui/button";
import { ScrollArea } from "@jaquelene/ui/scroll-area";
import { toasts } from "@jaquelene/ui/toast";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import type { CampaignPreview, CampaignSetup } from "#bridge/campaigns.ts";
import { getNoteName } from "#bridge/notes.ts";
import { pageScrollId } from "#renderer/app-shell/page-scroll.ts";
import { callBackend } from "#renderer/backend/client.ts";
import {
  campaignDraft,
  chooseNote,
  emptyCampaignDraft,
} from "#renderer/campaigns/campaign-draft.ts";
import { NoteCredit } from "#renderer/campaigns/note-credit.tsx";
import { OpeningScene } from "#renderer/campaigns/opening-scene.tsx";
import { useCampaignPreview } from "#renderer/campaigns/use-campaign-preview.ts";
import { formatTokens } from "#renderer/format-tokens.ts";
import { RenameButton } from "#renderer/items/rename-button.tsx";
import { notes, saveNotes } from "#renderer/notes/notes.ts";
import { useStore } from "#renderer/store.ts";

const charactersPerToken = 4;

const slots = [
  { key: "instructionsId", label: "Instructions" },
  { key: "scenarioId", label: "Scenario" },
  { key: "firstSceneId", label: "First scene" },
] as const;

function formatPreview({ noteCount, characterCount }: CampaignPreview) {
  const tokens = formatTokens(Math.ceil(characterCount / charactersPerToken));
  return `${noteCount} ${noteCount === 1 ? "note" : "notes"} included · about ${tokens} tokens`;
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

  return (
    <ScrollArea
      data-entrance="stage"
      data-scroll-restoration-id={pageScrollId}
      className="story-glow h-full"
      contentClassName="flex min-h-full flex-col justify-center py-6"
    >
      <div className="chat-column">
        <div className="mx-chat-gutter grid grid-cols-1 justify-items-center gap-6">
          <div className="grid w-full grid-cols-1 justify-items-center gap-4">
            <RenameButton
              className={`h-auto max-w-full px-3.5 py-1 story-title wrap-anywhere ${name ? "" : "text-muted"}`}
              noun="campaign"
              name={title}
              onRename={(newTitle) => campaignDraft.set({ ...draft, title: newTitle })}
            />
            <div className="grid w-full grid-cols-3 gap-2">
              {slots.map(({ key, label }) => (
                <NoteCredit
                  key={key}
                  label={label}
                  selected={findNote(setup[key])}
                  notes={allNotes.filter(({ id }) => id === setup[key] || !chosenIds.includes(id))}
                  usedIds={new Set(setups.map((saved) => saved[key]))}
                  onSelect={(noteId) =>
                    campaignDraft.set(
                      chooseNote({ ...campaignDraft.get(), ...setup }, key, noteId, setups),
                    )
                  }
                />
              ))}
            </div>
          </div>
          <div className="grid h-48 w-full grid-cols-1 content-center">
            {setup.firstSceneId ? (
              <OpeningScene noteId={setup.firstSceneId} />
            ) : (
              <p className="text-center chat-text text-balance text-muted">
                Choose a first scene, or begin with a blank page.
              </p>
            )}
          </div>
          <div className="grid justify-items-center gap-2">
            <Button
              variant="primary"
              className="h-9 px-5"
              disabled={isStarting}
              onClick={() => void start()}
            >
              Begin
            </Button>
            <p className="min-h-5 text-muted">
              {preview && preview.noteCount > 0 && formatPreview(preview)}
            </p>
          </div>
        </div>
      </div>
    </ScrollArea>
  );
}
