import ArrowLeft01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowLeft01Icon";
import ArrowRight01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowRight01Icon";
import Tick02Icon from "@hugeicons-pro/core-stroke-rounded/Tick02Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Button } from "@jaquelene/ui/button";
import { Collapsible } from "@jaquelene/ui/collapsible";
import { Item } from "@jaquelene/ui/item";
import { StepDots } from "@jaquelene/ui/step-dots";
import { toasts } from "@jaquelene/ui/toast";
import { TooltipButton } from "@jaquelene/ui/tooltip-button";
import { useNavigate } from "@tanstack/react-router";
import { useRef, useState } from "react";
import type { CampaignSetup } from "#bridge/campaigns.ts";
import { ItemPage } from "#renderer/app-shell/item-page.tsx";
import { callBackend } from "#renderer/backend/client.ts";
import {
  campaignDraft,
  emptyCampaignDraft,
  fillSetup,
  setupSteps,
} from "#renderer/campaigns/campaign-draft.ts";
import { CampaignName } from "#renderer/campaigns/campaign-name.tsx";
import { campaignLink } from "#renderer/campaigns/campaigns.ts";
import { DocumentStep } from "#renderer/campaigns/document-step.tsx";
import { documents, loadDocumentSummaries, saveDocuments } from "#renderer/documents/documents.ts";
import { NarratorPicker } from "#renderer/narrators/narrator-picker.tsx";
import { narrators } from "#renderer/narrators/narrators.ts";
import { useStore } from "#renderer/store.ts";

const steps = [{ key: "name", label: "Name" } as const, ...setupSteps];

function collectIds(...lists: readonly (readonly { id: string }[])[]) {
  return new Set(lists.flat().map(({ id }) => id));
}

export function NewCampaignPage({ pastSetups }: { pastSetups: readonly CampaignSetup[] }) {
  const navigate = useNavigate();
  const draft = useStore(campaignDraft);
  const allDocuments = useStore(documents) ?? [];
  const allNarrators = useStore(narrators) ?? [];
  const [isStarting, setIsStarting] = useState(false);
  const nextButton = useRef<HTMLButtonElement>(null);

  const setup = fillSetup(draft, pastSetups, collectIds(allDocuments, allNarrators));
  const chosenIds = Object.values(setup);
  const isNaming = draft.step === "name";
  const openSetupStep = setupSteps.find(({ key }) => key === draft.step);
  const [setupStep, setSetupStep] = useState(openSetupStep ?? setupSteps[0]);
  if (openSetupStep && openSetupStep !== setupStep) setSetupStep(openSetupStep);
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

  function rename(newTitle: string) {
    update(newTitle.trim() === "" ? { title: newTitle, step: "name" } : { title: newTitle });
  }

  function submitName() {
    if (isUnnamed) return;
    if (isNaming) moveBy(1);
    nextButton.current?.focus();
  }

  async function start() {
    setIsStarting(true);
    try {
      await saveDocuments();
      const savedDocuments = await loadDocumentSummaries();
      const savedSetup = fillSetup(
        campaignDraft.get(),
        pastSetups,
        collectIds(savedDocuments, narrators.get() ?? []),
      );
      const { id: campaignId } = await callBackend((backend) =>
        backend.StartCampaign({ ...savedSetup, title }),
      );
      await navigate(campaignLink(campaignId));
      campaignDraft.set(emptyCampaignDraft);
    } catch {
      setIsStarting(false);
      toasts.add({ title: "Couldn’t start the campaign. Try again." });
    }
  }

  return (
    <ItemPage>
      <Item.Sections className="my-auto grid-cols-1">
        <Collapsible.Root open={!isNaming}>
          <CampaignName
            name={draft.title}
            isLarge={isNaming}
            onChange={rename}
            onSubmit={submitName}
          />
          <Collapsible.Panel className="overflow-clip transition-[height,opacity] [overflow-clip-margin:4px] duration-300 data-ending-style:opacity-0 data-starting-style:opacity-0">
            <div className="pt-2">
              <Item.Group>
                <Item.Root>
                  <Item.Content aria-live="polite">
                    <div>{setupStep.label}</div>
                    <Item.Description>{setupStep.description}</Item.Description>
                  </Item.Content>
                  {setupStep.key === "narratorId" ? (
                    <NarratorPicker
                      key={setupStep.key}
                      label={setupStep.label}
                      selectedId={setup.narratorId}
                      onSelect={(narratorId) => update({ narratorId })}
                    />
                  ) : (
                    <DocumentStep
                      key={setupStep.key}
                      label={setupStep.label}
                      selected={allDocuments.find(({ id }) => id === setup[setupStep.key])}
                      documents={allDocuments.filter(({ id }) => !chosenIds.includes(id))}
                      usedIds={new Set(pastSetups.map((past) => past[setupStep.key]))}
                      onSelect={(documentId) => update({ [setupStep.key]: documentId })}
                    />
                  )}
                </Item.Root>
              </Item.Group>
            </div>
          </Collapsible.Panel>
        </Collapsible.Root>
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
