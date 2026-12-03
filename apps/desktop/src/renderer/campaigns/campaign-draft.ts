import { Struct } from "effect";
import type { CampaignSetup, CampaignSlot } from "#bridge/campaigns.ts";
import type { DocumentSummary } from "#bridge/documents.ts";
import { createStore } from "#renderer/store.ts";

interface SlotStep {
  label: string;
  description: string;
  rememberPer: readonly CampaignSlot[] | null;
}

const slotSteps = {
  worldId: {
    label: "World",
    description: "Its people, places and rules",
    rememberPer: null,
  },
  pcId: {
    label: "Your character",
    description: "Who you play in the story",
    rememberPer: ["worldId"],
  },
  instructionsId: {
    label: "System instructions",
    description: "How the AI should tell the story",
    rememberPer: [],
  },
  openingId: {
    label: "Opening",
    description: "What you read first, or skip it to start yourself",
    rememberPer: ["worldId"],
  },
} satisfies Record<CampaignSlot, SlotStep>;

const slots = Struct.keys(slotSteps);

export const documentSteps = slots.map((key) => ({ key, ...slotSteps[key] }));

interface CampaignDraft extends Partial<CampaignSetup> {
  step: CampaignSlot | "name";
  title: string;
}

export const emptyCampaignDraft: CampaignDraft = { step: "name", title: "" };

export const campaignDraft = createStore(emptyCampaignDraft);

export function fillSetup(
  draft: Partial<CampaignSetup>,
  pastSetups: readonly CampaignSetup[],
  documents: readonly DocumentSummary[],
): CampaignSetup {
  const setup: Record<CampaignSlot, string | null> = Struct.Record(slots, null);
  const chosenIds = new Set(slots.map((slot) => draft[slot]));

  function remember(slot: CampaignSlot, rememberPer: readonly CampaignSlot[]) {
    const past = pastSetups.find((pastSetup) =>
      rememberPer.every((key) => setup[key] !== null && pastSetup[key] === setup[key]),
    );
    const id = past?.[slot];
    return id && !chosenIds.has(id) ? id : null;
  }

  for (const slot of slots) {
    const { rememberPer } = slotSteps[slot];
    const drafted = draft[slot];
    const id = drafted === undefined && rememberPer ? remember(slot, rememberPer) : drafted;
    setup[slot] = id && documents.some((document) => document.id === id) ? id : null;
    chosenIds.add(setup[slot]);
  }

  return setup;
}
