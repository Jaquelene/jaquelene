import Tick02Icon from "@hugeicons-pro/core-stroke-rounded/Tick02Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Button } from "@jaquelene/ui/button";
import { Item } from "@jaquelene/ui/item";
import { StepDots } from "@jaquelene/ui/step-dots";
import { toasts } from "@jaquelene/ui/toast";
import { useNavigate } from "@tanstack/react-router";
import { useRef, useState } from "react";
import type { CampaignSetup } from "#bridge/campaigns.ts";
import { getNoteName } from "#bridge/notes.ts";
import { ItemPage } from "#renderer/app-shell/item-page.tsx";
import { callBackend } from "#renderer/backend/client.ts";
import {
  campaignDraft,
  type CampaignStep,
  emptyCampaignDraft,
  fillSetup,
} from "#renderer/campaigns/campaign-draft.ts";
import { NoteStep } from "#renderer/campaigns/note-step.tsx";
import { RenameButton } from "#renderer/items/rename-button.tsx";
import { notes, saveNotes } from "#renderer/notes/notes.ts";
import { useStore } from "#renderer/store.ts";

const noteSteps = [
  {
    key: "instructionsId",
    label: "Instructions",
    question: "How should the story be told?",
    description: "Its tone, style and rules",
  },
  {
    key: "scenarioId",
    label: "Scenario",
    question: "What’s the story about?",
    description: "Its world, characters and situation",
  },
  {
    key: "firstSceneId",
    label: "First scene",
    question: "How does the story open?",
    description: "The first thing you’ll read",
  },
] as const;

const nameStep = { key: "name", label: "Name", question: "What’s it called?" } as const;
const steps = [...noteSteps, nameStep];

export function NewCampaignPage({ pastSetups }: { pastSetups: readonly CampaignSetup[] }) {
  const navigate = useNavigate();
  const draft = useStore(campaignDraft);
  const allNotes = useStore(notes) ?? [];
  const [isStarting, setIsStarting] = useState(false);
  const question = useRef<HTMLHeadingElement>(null);

  const setup = fillSetup(draft, pastSetups, allNotes);
  const chosenIds = Object.values(setup);
  const noteStep = noteSteps.find(({ key }) => key === draft.step);
  const stepIndex = steps.findIndex(({ key }) => key === draft.step);
  const previousStep = steps[stepIndex - 1];
  const nextStep = steps[stepIndex + 1];
  const scenario = allNotes.find(({ id }) => id === setup.scenarioId);
  const title = draft.title || (scenario ? getNoteName(scenario) : "Untitled campaign");

  function update(changes: Partial<typeof draft>) {
    campaignDraft.set({ ...campaignDraft.get(), ...changes });
  }

  function openStep(step: CampaignStep) {
    update({ step });
    question.current?.focus({ preventScroll: true });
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
      <Item.Sections className="my-auto grid-cols-1">
        <Item.Section className="grid-cols-1">
          <Item.SectionTitle ref={question} tabIndex={-1} className="outline-none">
            {(noteStep ?? nameStep).question}
          </Item.SectionTitle>
          <Item.Group>
            <Item.Root>
              {noteStep ? (
                <NoteStep
                  key={noteStep.key}
                  label={noteStep.label}
                  description={noteStep.description}
                  selected={allNotes.find(({ id }) => id === setup[noteStep.key])}
                  notes={allNotes.filter(({ id }) => !chosenIds.includes(id))}
                  usedIds={new Set(pastSetups.map((past) => past[noteStep.key]))}
                  onSelect={(noteId) => update({ [noteStep.key]: noteId })}
                />
              ) : (
                <>
                  <div className="truncate">{title}</div>
                  <RenameButton
                    noun="campaign"
                    name={title}
                    onRename={(newTitle) => update({ title: newTitle })}
                  />
                </>
              )}
            </Item.Root>
          </Item.Group>
        </Item.Section>
        <div className="flex justify-between">
          <StepDots.Root aria-label="Steps" className="px-3.5">
            {steps.map(({ key, label }) => (
              <StepDots.Dot
                key={key}
                label={label}
                isCurrent={key === draft.step}
                isDone={key !== "name" && setup[key] !== null}
                doneIcon={<HugeiconsIcon icon={Tick02Icon} />}
                onClick={() => update({ step: key })}
              />
            ))}
          </StepDots.Root>
          <Item.Control>
            {previousStep && <Button onClick={() => openStep(previousStep.key)}>Back</Button>}
            {nextStep ? (
              <Button onClick={() => openStep(nextStep.key)}>Next</Button>
            ) : (
              <Button
                disabled={isStarting}
                onClick={({ detail: clickCount }) => {
                  if (clickCount <= 1) void start();
                }}
              >
                Begin
              </Button>
            )}
          </Item.Control>
        </div>
      </Item.Sections>
    </ItemPage>
  );
}
