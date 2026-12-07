import { Schema } from "effect";
import { FileKind } from "#bridge/file-kinds.ts";
import { AspectRatio } from "#bridge/images.ts";
import { ScenarioDescriptionText, ScenarioTitleText } from "#bridge/scenario-fields.ts";

const idChoice = Schema.optionalKey(Schema.NullOr(Schema.String));
const scenarioPieceChoices = {
  worldId: idChoice,
  protagonistId: idChoice,
  narratorId: idChoice,
  openingId: idChoice,
};
const scenarioArtworkChoices = { coverId: idChoice, bannerId: idChoice, iconId: idChoice };

export const toolInputs = {
  SearchFiles: { query: Schema.String },
  ReadFile: { id: Schema.String },
  ReadDocument: { id: Schema.String },
  EditDocument: {
    id: Schema.String,
    edits: Schema.Array(Schema.Struct({ find: Schema.String, replace: Schema.String })),
  },
  CreateDocument: { name: Schema.String, text: Schema.String },
  ReadCampaign: { id: Schema.String },
  ReadCampaignMessages: { id: Schema.String, before: Schema.optionalKey(Schema.Number) },
  SearchCampaign: { id: Schema.String, query: Schema.String },
  ReadScenario: { id: Schema.String },
  CreateScenario: {
    title: ScenarioTitleText,
    description: Schema.optionalKey(ScenarioDescriptionText),
    ...scenarioPieceChoices,
  },
  EditScenario: {
    id: Schema.String,
    title: Schema.optionalKey(ScenarioTitleText),
    description: Schema.optionalKey(ScenarioDescriptionText),
    ...scenarioPieceChoices,
    ...scenarioArtworkChoices,
  },
  GenerateImage: {
    name: Schema.String,
    prompt: Schema.String,
    references: Schema.optionalKey(Schema.Array(Schema.String)),
    aspectRatio: Schema.optionalKey(AspectRatio),
  },
} satisfies Record<string, Schema.Struct.Fields>;

export const StepStatus = Schema.Literals(["running", "done", "failed", "declined", "blocked"]);
export type StepStatus = typeof StepStatus.Type;

const progress = {
  callId: Schema.String,
  status: StepStatus,
  startedAt: Schema.Number,
  tookMs: Schema.NullOr(Schema.Number),
};

const lineCounts = { added: Schema.Number, removed: Schema.Number };

export const ToolStep = Schema.Union([
  Schema.TaggedStruct("SearchFiles", { ...toolInputs.SearchFiles, ...progress }),
  Schema.TaggedStruct("ReadFile", {
    ...toolInputs.ReadFile,
    kind: Schema.optionalKey(FileKind),
    ...progress,
  }),
  Schema.TaggedStruct("ReadDocument", { ...toolInputs.ReadDocument, ...progress }),
  Schema.TaggedStruct("EditDocument", {
    id: Schema.String,
    ...lineCounts,
    ...progress,
  }),
  Schema.TaggedStruct("CreateDocument", { name: Schema.String, ...lineCounts, ...progress }),
  Schema.TaggedStruct("ListCampaigns", progress),
  Schema.TaggedStruct("ReadCampaign", { ...toolInputs.ReadCampaign, ...progress }),
  Schema.TaggedStruct("ReadCampaignMessages", { ...toolInputs.ReadCampaignMessages, ...progress }),
  Schema.TaggedStruct("SearchCampaign", { ...toolInputs.SearchCampaign, ...progress }),
  Schema.TaggedStruct("ListScenarios", progress),
  Schema.TaggedStruct("ReadScenario", { ...toolInputs.ReadScenario, ...progress }),
  Schema.TaggedStruct("CreateScenario", { title: Schema.String, ...progress }),
  Schema.TaggedStruct("EditScenario", { id: Schema.String, ...progress }),
  Schema.TaggedStruct("GenerateImage", {
    name: Schema.String,
    references: toolInputs.GenerateImage.references,
    aspectRatio: toolInputs.GenerateImage.aspectRatio,
    id: Schema.optionalKey(Schema.String),
    ...progress,
  }),
  Schema.TaggedStruct("UnknownTool", { name: Schema.String, ...progress }),
]);
export type ToolStep = typeof ToolStep.Type;

export const ThoughtStep = Schema.TaggedStruct("Thought", {
  text: Schema.String,
  startedAt: Schema.Number,
  tookMs: Schema.NullOr(Schema.Number),
});
export type ThoughtStep = typeof ThoughtStep.Type;

export const CompactionStep = Schema.TaggedStruct("Compaction", {
  status: Schema.Literals(["running", "done", "failed"]),
  startedAt: Schema.Number,
  tookMs: Schema.NullOr(Schema.Number),
  before: Schema.Number,
  after: Schema.NullOr(Schema.Number),
});
export type CompactionStep = typeof CompactionStep.Type;

export const ReplyStep = Schema.Union([ThoughtStep, CompactionStep, ToolStep]);
export type ReplyStep = typeof ReplyStep.Type;

export function isToolStep(step: ReplyStep): step is ToolStep {
  return step._tag !== "Thought" && step._tag !== "Compaction";
}

export function isThought(step: ReplyStep): step is ThoughtStep {
  return step._tag === "Thought";
}

export function isStepRunning(step: ReplyStep) {
  return isThought(step) ? step.tookMs === null : step.status === "running";
}
