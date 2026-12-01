import ArrowLeft01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowLeft01Icon";
import ArrowRight01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowRight01Icon";
import Tick02Icon from "@hugeicons-pro/core-stroke-rounded/Tick02Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Button } from "@jaquelene/ui/button";
import { Item } from "@jaquelene/ui/item";
import { StepDots } from "@jaquelene/ui/step-dots";
import { toasts } from "@jaquelene/ui/toast";
import { TooltipButton } from "@jaquelene/ui/tooltip-button";
import { useNavigate } from "@tanstack/react-router";
import { type SubmitEvent, useRef, useState } from "react";
import type { CampaignSetup } from "#bridge/campaigns.ts";
import { ItemPage } from "#renderer/app-shell/item-page.tsx";
import { callBackend } from "#renderer/backend/client.ts";
import {
  campaignDraft,
  emptyCampaignDraft,
  fillSetup,
} from "#renderer/campaigns/campaign-draft.ts";
import { NoteStep } from "#renderer/campaigns/note-step.tsx";
import { notes, saveNotes } from "#renderer/notes/notes.ts";
import { useStore } from "#renderer/store.ts";

const nameStep = { key: "name", label: "Name" } as const;

const noteSteps = [
  {
    key: "worldId",
    label: "World",
    description: "Its people, places and rules",
  },
  {
    key: "instructionsId",
    label: "System instructions",
    description: "How the AI should tell the story",
  },
  {
    key: "openingId",
    label: "Opening",
    description: "What you read first, or skip it to start yourself",
  },
] as const;

const steps = [nameStep, ...noteSteps];

export function NewCampaignPage({ pastSetups }: { pastSetups: readonly CampaignSetup[] }) {
  const navigate = useNavigate();
  const draft = useStore(campaignDraft);
  const allNotes = useStore(notes) ?? [];
  const [isStarting, setIsStarting] = useState(false);
  const nextButton = useRef<HTMLButtonElement>(null);

  const setup = fillSetup(draft, pastSetups, allNotes);
  const chosenIds = Object.values(setup);
  const noteStep = noteSteps.find(({ key }) => key === draft.step);
  const stepIndex = steps.findIndex(({ key }) => key === draft.step);
  const isLastStep = stepIndex === steps.length - 1;
  const title = draft.title.trim();
  const isUnnamed = title === "";

  function update(changes: Partial<typeof draft>) {
    campaignDraft.set({ ...campaignDraft.get(), ...changes });
  }

  function moveBy(offset: number) {
    const step = steps[stepIndex + offset];
    if (step) update({ step: step.key });
  }

  function submitName(event: SubmitEvent) {
    event.preventDefault();
    if (isUnnamed) return;
    moveBy(1);
    nextButton.current?.focus();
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
        <Item.Group>
          <Item.Root>
            <Item.Content aria-live="polite">
              <div>{(noteStep ?? nameStep).label}</div>
              {noteStep && <Item.Description>{noteStep.description}</Item.Description>}
            </Item.Content>
            {noteStep ? (
              <NoteStep
                key={noteStep.key}
                label={noteStep.label}
                selected={allNotes.find(({ id }) => id === setup[noteStep.key])}
                notes={allNotes.filter(({ id }) => !chosenIds.includes(id))}
                usedIds={new Set(pastSetups.map((past) => past[noteStep.key]))}
                onSelect={(noteId) => update({ [noteStep.key]: noteId })}
              />
            ) : (
              <form className="min-w-0 flex-1" onSubmit={submitName}>
                <input
                  autoFocus={isUnnamed}
                  aria-label="Name"
                  className="h-7 w-full bg-transparent px-2.5 text-right outline-none placeholder:text-muted"
                  placeholder="Name your campaign"
                  value={draft.title}
                  onChange={(event) => update({ title: event.currentTarget.value })}
                />
              </form>
            )}
          </Item.Root>
        </Item.Group>
        <div className="flex gap-2">
          <div className="flex">
            <StepDots.Root aria-label="Steps" className="px-3.5">
              {steps.map((step) => (
                <StepDots.Dot
                  key={step.key}
                  label={step.label}
                  isCurrent={step.key === draft.step}
                  isDone={step.key === "name" ? !isUnnamed : setup[step.key] !== null}
                  doneIcon={<HugeiconsIcon icon={Tick02Icon} />}
                  disabled={isUnnamed && step.key !== draft.step}
                  onClick={() => update({ step: step.key })}
                />
              ))}
            </StepDots.Root>
            <TooltipButton
              label="Previous step"
              focusableWhenDisabled
              disabled={stepIndex === 0}
              onClick={() => moveBy(-1)}
            >
              <HugeiconsIcon icon={ArrowLeft01Icon} />
            </TooltipButton>
            <TooltipButton
              ref={nextButton}
              label="Next step"
              focusableWhenDisabled
              disabled={isUnnamed || isLastStep}
              onClick={() => moveBy(1)}
            >
              <HugeiconsIcon icon={ArrowRight01Icon} />
            </TooltipButton>
          </div>
          {isLastStep && (
            <Button disabled={isStarting} onClick={() => void start()}>
              Begin
            </Button>
          )}
        </div>
      </Item.Sections>
    </ItemPage>
  );
}
