import { Schema } from "effect";
import { Rpc, RpcGroup } from "effect/rpc";
import { Chat } from "#bridge/chats.ts";
import { Document, DocumentSummary } from "#bridge/documents.ts";

export const CampaignSetup = Schema.Struct({
  worldId: Schema.NullOr(Schema.String),
  pcId: Schema.NullOr(Schema.String),
  narratorId: Schema.NullOr(Schema.String),
  openingId: Schema.NullOr(Schema.String),
});
export type CampaignSetup = typeof CampaignSetup.Type;
export type CampaignSlot = keyof CampaignSetup;
export type DocumentSlot = Exclude<CampaignSlot, "narratorId">;

export const CampaignDocumentRole = Schema.Literals(["world", "pc", "linked"]);
export type CampaignDocumentRole = typeof CampaignDocumentRole.Type;

export const CampaignDocumentSummary = Schema.Struct({
  ...DocumentSummary.fields,
  role: CampaignDocumentRole,
});
export type CampaignDocumentSummary = typeof CampaignDocumentSummary.Type;

export const CampaignCovers = Schema.Record(Schema.String, Schema.String);
export type CampaignCovers = typeof CampaignCovers.Type;

export class CampaignRpcs extends RpcGroup.make(
  Rpc.make("WatchCampaignCovers", { success: CampaignCovers, stream: true }),
  Rpc.make("SetCampaignCover", {
    payload: { chatId: Schema.String, assetId: Schema.NullOr(Schema.String) },
  }),
  Rpc.make("GetCampaignSetups", { success: Schema.Array(CampaignSetup) }),
  Rpc.make("StartCampaign", {
    payload: { ...CampaignSetup.fields, title: Schema.NonEmptyString },
    success: Chat,
  }),
  Rpc.make("WatchCampaignDocuments", {
    payload: { chatId: Schema.String },
    success: Schema.Array(CampaignDocumentSummary),
    stream: true,
  }),
  Rpc.make("GetCampaignDocument", {
    payload: { chatId: Schema.String, id: Schema.String },
    success: Schema.NullOr(Document),
  }),
  Rpc.make("SaveCampaignDocument", { payload: { chatId: Schema.String, ...Document.fields } }),
  Rpc.make("AddCampaignDocument", { payload: { chatId: Schema.String, id: Schema.String } }),
  Rpc.make("WatchCampaignNarrator", {
    payload: { chatId: Schema.String },
    success: Schema.NullOr(Schema.String),
    stream: true,
  }),
  Rpc.make("SetCampaignNarrator", {
    payload: { chatId: Schema.String, narratorId: Schema.NullOr(Schema.String) },
  }),
) {}
