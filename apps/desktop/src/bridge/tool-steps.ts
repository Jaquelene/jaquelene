import { Schema } from "effect";

export const toolInputs = {
  SearchDocuments: { query: Schema.String },
  ReadDocument: { id: Schema.String },
  EditDocument: {
    id: Schema.String,
    edits: Schema.Array(Schema.Struct({ find: Schema.String, replace: Schema.String })),
  },
  CreateDocument: { name: Schema.String, text: Schema.String },
  ReadCampaign: { id: Schema.String },
  ReadCampaignMessages: { id: Schema.String, before: Schema.optionalKey(Schema.Number) },
  SearchCampaign: { id: Schema.String, query: Schema.String },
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
  Schema.TaggedStruct("SearchDocuments", { ...toolInputs.SearchDocuments, ...progress }),
  Schema.TaggedStruct("ReadDocument", { ...toolInputs.ReadDocument, ...progress }),
  Schema.TaggedStruct("EditDocument", { id: Schema.String, ...lineCounts, ...progress }),
  Schema.TaggedStruct("CreateDocument", { name: Schema.String, ...lineCounts, ...progress }),
  Schema.TaggedStruct("ListCampaigns", progress),
  Schema.TaggedStruct("ReadCampaign", { ...toolInputs.ReadCampaign, ...progress }),
  Schema.TaggedStruct("ReadCampaignMessages", { ...toolInputs.ReadCampaignMessages, ...progress }),
  Schema.TaggedStruct("SearchCampaign", { ...toolInputs.SearchCampaign, ...progress }),
  Schema.TaggedStruct("UnknownTool", { name: Schema.String, ...progress }),
]);
export type ToolStep = typeof ToolStep.Type;
