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

const failed = Schema.Boolean;

export const ToolStep = Schema.Union([
  Schema.TaggedStruct("SearchDocuments", { ...toolInputs.SearchDocuments, failed }),
  Schema.TaggedStruct("ReadDocument", { ...toolInputs.ReadDocument, failed }),
  Schema.TaggedStruct("EditDocument", { id: toolInputs.EditDocument.id, failed }),
  Schema.TaggedStruct("CreateDocument", { name: toolInputs.CreateDocument.name, failed }),
  Schema.TaggedStruct("ListCampaigns", { failed }),
  Schema.TaggedStruct("ReadCampaign", { ...toolInputs.ReadCampaign, failed }),
  Schema.TaggedStruct("ReadCampaignMessages", { ...toolInputs.ReadCampaignMessages, failed }),
  Schema.TaggedStruct("SearchCampaign", { ...toolInputs.SearchCampaign, failed }),
  Schema.TaggedStruct("UnknownTool", { name: Schema.String, failed }),
]);
export type ToolStep = typeof ToolStep.Type;
