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
import { useState } from "react";
import type { CampaignSetup } from "#bridge/campaigns.ts";
import { getNoteName } from "#bridge/notes.ts";
import { ItemPage } from "#renderer/app-shell/item-page.tsx";
import { callBackend } from "#renderer/backend/client.ts";
import {
  campaignDraft,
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
    label: "System instructions",
    description: "How the AI should tell the story",
  },
  {
    key: "scenarioId",
    label: "World",
    description: "Its people, places and rules",
  },
  {
    key: "firstSceneId",
    label: "Opening",
    description: "What you read first, or skip it to start yourself",
  },
] as const;

const nameStep = {
  key: "name",
  label: "Name",
  description: "What the campaign is called",
} as const;
const steps = [...noteSteps, nameStep];

export function NewCampaignPage({ pastSetups }: { pastSetups: readonly CampaignSetup[] }) {
  const navigate = useNavigate();
  const draft = useStore(campaignDraft);
  const allNotes = useStore(notes) ?? [];
  const [isStarting, setIsStarting] = useState(false);

  const setup = fillSetup(draft, pastSetups, allNotes);
  const chosenIds = Object.values(setup);
  const noteStep = noteSteps.find(({ key }) => key === draft.step);
  const { label, description } = noteStep ?? nameStep;
  const stepIndex = steps.findIndex(({ key }) => key === draft.step);
  const isLastStep = stepIndex === steps.length - 1;
  const scenario = allNotes.find(({ id }) => id === setup.scenarioId);
  const title = draft.title || (scenario ? getNoteName(scenario) : "Untitled campaign");

  function update(changes: Partial<typeof draft>) {
    campaignDraft.set({ ...campaignDraft.get(), ...changes });
  }

  function moveBy(offset: number) {
    const step = steps[stepIndex + offset];
    if (step) update({ step: step.key });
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
              <div>{label}</div>
              <Item.Description>{description}</Item.Description>
            </Item.Content>
            {noteStep ? (
              <NoteStep
                key={noteStep.key}
                label={label}
                selected={allNotes.find(({ id }) => id === setup[noteStep.key])}
                notes={allNotes.filter(({ id }) => !chosenIds.includes(id))}
                usedIds={new Set(pastSetups.map((past) => past[noteStep.key]))}
                onSelect={(noteId) => update({ [noteStep.key]: noteId })}
              />
            ) : (
              <RenameButton
                noun="campaign"
                name={title}
                onRename={(newTitle) => update({ title: newTitle })}
              />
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
                  isDone={step.key !== "name" && setup[step.key] !== null}
                  doneIcon={<HugeiconsIcon icon={Tick02Icon} />}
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
              label="Next step"
              focusableWhenDisabled
              disabled={isLastStep}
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
