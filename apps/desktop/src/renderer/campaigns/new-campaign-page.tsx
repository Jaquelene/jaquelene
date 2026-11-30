import Tick02Icon from "@hugeicons-pro/core-stroke-rounded/Tick02Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Button } from "@jaquelene/ui/button";
import { Item } from "@jaquelene/ui/item";
import { ScrollArea } from "@jaquelene/ui/scroll-area";
import { Tabs } from "@jaquelene/ui/tabs";
import { toasts } from "@jaquelene/ui/toast";
import { useNavigate } from "@tanstack/react-router";
import { useRef, useState } from "react";
import type { CampaignSetup } from "#bridge/campaigns.ts";
import { getNoteName, type NoteExcerpt, replaceNoteLinks } from "#bridge/notes.ts";
import { callBackend } from "#renderer/backend/client.ts";
import {
  campaignDraft,
  type CampaignStep,
  emptyCampaignDraft,
  fillSetup,
} from "#renderer/campaigns/campaign-draft.ts";
import { CampaignReview } from "#renderer/campaigns/campaign-review.tsx";
import { NoteChoices } from "#renderer/campaigns/note-choices.tsx";
import { notes, saveNotes } from "#renderer/notes/notes.ts";
import { useStore } from "#renderer/store.ts";

const choices = [
  {
    key: "instructionsId",
    label: "Instructions",
    question: "How should the story be told?",
    description: "You can reuse instructions in any campaign",
  },
  {
    key: "scenarioId",
    label: "Scenario",
    question: "What’s the story about?",
    description: "Notes your scenario links to are included",
  },
  {
    key: "firstSceneId",
    label: "First scene",
    question: "How does it open?",
    description: "This is the first thing you’ll read",
  },
] as const;

const steps: readonly CampaignStep[] = [...choices.map(({ key }) => key), "review"];

interface Props {
  pastSetups: readonly CampaignSetup[];
  excerpts: readonly NoteExcerpt[];
}

export function NewCampaignPage({ pastSetups, excerpts }: Props) {
  const navigate = useNavigate();
  const draft = useStore(campaignDraft);
  const allNotes = useStore(notes) ?? [];
  const [isStarting, setIsStarting] = useState(false);
  const viewport = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  const setup = fillSetup(draft, pastSetups, allNotes);
  const chosenIds = Object.values(setup);
  const stepIndex = steps.indexOf(draft.step);
  const choice = choices.find(({ key }) => key === draft.step);

  function findName(noteId: string | null) {
    const note = allNotes.find(({ id }) => id === noteId);
    return note && getNoteName(note);
  }

  const title = draft.title || findName(setup.scenarioId) || "Untitled campaign";

  function update(changes: Partial<typeof draft>) {
    campaignDraft.set({ ...campaignDraft.get(), ...changes });
  }

  function openStep(step: CampaignStep) {
    update({ step });
    viewport.current?.scrollTo({ top: 0 });
  }

  function moveBy(offset: number) {
    const step = steps[stepIndex + offset];
    if (!step) return;
    openStep(step);
    panel.current?.focus({ preventScroll: true });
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

  const footer = (
    <div className="border-t border-line">
      <div className="mx-auto flex h-11 max-w-2xl items-center justify-end gap-2 px-6">
        {stepIndex > 0 && (
          <Button variant="ghost" className="mr-auto -ml-2.5" onClick={() => moveBy(-1)}>
            Back
          </Button>
        )}
        {choice ? (
          <>
            <Button
              variant="ghost"
              onClick={() => {
                update({ [choice.key]: null });
                moveBy(1);
              }}
            >
              Skip
            </Button>
            <Button
              variant="primary"
              disabled={setup[choice.key] === null}
              onClick={() => moveBy(1)}
            >
              Continue
            </Button>
          </>
        ) : (
          <Button
            variant="primary"
            disabled={isStarting}
            onClick={({ detail: clickCount }) => {
              if (clickCount <= 1) void start();
            }}
          >
            Begin
          </Button>
        )}
      </div>
    </div>
  );

  return (
    <Tabs.Root value={draft.step} onValueChange={openStep} className="h-full">
      <ScrollArea
        ref={viewport}
        className="h-full"
        contentClassName="mx-auto grid max-w-2xl grid-cols-1 gap-6 px-6 py-8"
        footer={footer}
      >
        <Tabs.List aria-label="Steps" className="@container w-full whitespace-nowrap">
          {choices.map(({ key, label }) => (
            <Tabs.Tab key={key} value={key} className="flex-1 justify-center gap-1.5 px-0">
              {label}
              {setup[key] && (
                <HugeiconsIcon
                  role="img"
                  aria-label="Chosen"
                  icon={Tick02Icon}
                  className="hidden size-3.5 @sm:block"
                />
              )}
            </Tabs.Tab>
          ))}
          <Tabs.Tab value="review" className="flex-1 justify-center px-0">
            Review
          </Tabs.Tab>
          <Tabs.Indicator />
        </Tabs.List>
        <Tabs.Panel
          ref={panel}
          value={draft.step}
          tabIndex={-1}
          className="outline-none"
          render={<Item.Sections />}
        >
          {choice ? (
            <NoteChoices
              key={choice.key}
              question={choice.question}
              description={choice.description}
              notes={allNotes.filter(
                ({ id }) => id === setup[choice.key] || !chosenIds.includes(id),
              )}
              usedIds={new Set(pastSetups.map((past) => past[choice.key]))}
              excerpts={
                new Map(
                  excerpts.map(({ id, excerpt }) => [id, replaceNoteLinks(excerpt, allNotes)]),
                )
              }
              selectedId={setup[choice.key]}
              onSelect={(noteId) => update({ [choice.key]: noteId })}
            />
          ) : (
            <CampaignReview
              title={title}
              setup={setup}
              choices={choices.map(({ key, label }) => ({ label, name: findName(setup[key]) }))}
              onRename={(newTitle) => update({ title: newTitle })}
            />
          )}
        </Tabs.Panel>
      </ScrollArea>
    </Tabs.Root>
  );
}
