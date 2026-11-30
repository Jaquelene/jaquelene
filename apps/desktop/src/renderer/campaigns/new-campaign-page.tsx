import { Button } from "@jaquelene/ui/button";
import { Item } from "@jaquelene/ui/item";
import { toasts } from "@jaquelene/ui/toast";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import type { CampaignPreview, CampaignSetup } from "#bridge/campaigns.ts";
import { getNoteName } from "#bridge/notes.ts";
import { ItemPage } from "#renderer/app-shell/item-page.tsx";
import { callBackend } from "#renderer/backend/client.ts";
import {
  campaignDraft,
  chooseNote,
  emptyCampaignDraft,
} from "#renderer/campaigns/campaign-draft.ts";
import { NoteItem } from "#renderer/campaigns/note-item.tsx";
import { useCampaignPreview } from "#renderer/campaigns/use-campaign-preview.ts";
import { formatTokens } from "#renderer/format-tokens.ts";
import { RenameButton } from "#renderer/items/rename-button.tsx";
import { notes, saveNotes } from "#renderer/notes/notes.ts";
import { useStore } from "#renderer/store.ts";

const charactersPerToken = 4;

const slots = [
  { key: "premiseId", label: "Premise", description: "What the story is about" },
  { key: "firstSceneId", label: "First scene", description: "How the story opens" },
  { key: "instructionsId", label: "Instructions", description: "How the model should write" },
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
  const premise = findNote(draft.premiseId);
  const setup: CampaignSetup = {
    premiseId: premise?.id ?? null,
    firstSceneId: findNote(draft.firstSceneId)?.id ?? null,
    instructionsId: findNote(draft.instructionsId)?.id ?? null,
  };
  const chosenIds = Object.values(setup);
  const title = draft.title || (premise ? getNoteName(premise) : "Untitled campaign");
  const preview = useCampaignPreview(setup);

  async function start() {
    setIsStarting(true);
    try {
      await saveNotes();
      const { id: campaignId } = await callBackend((backend) =>
        backend.StartCampaign({ ...setup, title }),
      );
      await navigate({ to: "/campaigns/$campaignId", params: { campaignId } });
      campaignDraft.set(emptyCampaignDraft);
    } catch {
      setIsStarting(false);
      toasts.add({ title: "Couldn’t start the campaign. Try again." });
    }
  }

  return (
    <ItemPage>
      <Item.Sections>
        <Item.Group>
          <Item.Root>
            <div>Name</div>
            <Item.Control>
              <RenameButton
                noun="campaign"
                name={title}
                onRename={(newTitle) => campaignDraft.set({ ...draft, title: newTitle })}
              />
            </Item.Control>
          </Item.Root>
          {slots.map(({ key, ...slot }) => (
            <NoteItem
              key={key}
              {...slot}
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
        </Item.Group>
        <div className="flex items-center justify-between gap-6 px-4">
          <p className="text-muted">{preview && preview.noteCount > 0 && formatPreview(preview)}</p>
          <Button disabled={isStarting} onClick={() => void start()}>
            Start campaign
          </Button>
        </div>
      </Item.Sections>
    </ItemPage>
  );
}
