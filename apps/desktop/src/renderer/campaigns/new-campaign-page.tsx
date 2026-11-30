import { Markdown } from "@jaquelene/markdown";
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
  emptyCampaignDraft,
  fillSetup,
} from "#renderer/campaigns/campaign-draft.ts";
import { NoteItem } from "#renderer/campaigns/note-item.tsx";
import { useCampaignPreview } from "#renderer/campaigns/campaign-preview.ts";
import { formatTokens } from "#renderer/format-tokens.ts";
import { RenameButton } from "#renderer/items/rename-button.tsx";
import { notes, saveNotes } from "#renderer/notes/notes.ts";
import { useStore } from "#renderer/store.ts";

const charactersPerToken = 4;

function formatSize({ noteCount, characterCount }: CampaignPreview) {
  const tokens = formatTokens(Math.ceil(characterCount / charactersPerToken));
  return `${noteCount} ${noteCount === 1 ? "note" : "notes"} · about ${tokens} tokens`;
}

interface Props {
  pastSetups: readonly CampaignSetup[];
  loadedPreview: CampaignPreview | undefined;
}

export function NewCampaignPage({ pastSetups, loadedPreview }: Props) {
  const navigate = useNavigate();
  const draft = useStore(campaignDraft);
  const allNotes = useStore(notes) ?? [];
  const [isStarting, setIsStarting] = useState(false);

  const setup = fillSetup(draft, pastSetups, allNotes);
  const chosenIds = Object.values(setup);
  const preview = useCampaignPreview(setup, loadedPreview);
  const scenario = allNotes.find(({ id }) => id === setup.scenarioId);
  const title = draft.title || (scenario ? getNoteName(scenario) : "Untitled campaign");

  function update(changes: Partial<typeof draft>) {
    campaignDraft.set({ ...campaignDraft.get(), ...changes });
  }

  function getNoteProps(key: keyof CampaignSetup) {
    return {
      selected: allNotes.find(({ id }) => id === setup[key]),
      notes: allNotes.filter(({ id }) => id === setup[key] || !chosenIds.includes(id)),
      usedIds: new Set(pastSetups.map((past) => past[key])),
      onSelect: (noteId: string | null) => update({ [key]: noteId }),
    };
  }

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
      <Item.Sections className="my-auto">
        <Item.Group>
          <Item.Root>
            <div>Name</div>
            <RenameButton
              noun="campaign"
              name={title}
              onRename={(newTitle) => update({ title: newTitle })}
            />
          </Item.Root>
        </Item.Group>
        <Item.Section>
          <Item.Header className="px-4">
            <Item.Title>Background</Item.Title>
            {preview && preview.noteCount > 0 && (
              <Item.Subtitle className="text-right">{formatSize(preview)}</Item.Subtitle>
            )}
          </Item.Header>
          <Item.Group>
            <NoteItem
              label="Instructions"
              description="How the story is told"
              {...getNoteProps("instructionsId")}
            />
            <NoteItem
              label="Scenario"
              description="What the story is about"
              {...getNoteProps("scenarioId")}
            />
          </Item.Group>
        </Item.Section>
        <Item.Section>
          <Item.SectionTitle>Opening</Item.SectionTitle>
          <Item.Group>
            <NoteItem
              label="First scene"
              description="What you read first"
              {...getNoteProps("firstSceneId")}
            />
            {preview?.opening && (
              <Item.Body>
                <Markdown className="line-clamp-8 chat-text" text={preview.opening} />
              </Item.Body>
            )}
          </Item.Group>
        </Item.Section>
        <Button
          variant="primary"
          className="justify-self-end"
          disabled={isStarting}
          onClick={() => void start()}
        >
          Begin
        </Button>
      </Item.Sections>
    </ItemPage>
  );
}
