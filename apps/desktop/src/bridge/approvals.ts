import { Schema } from "effect";
import { Rpc, RpcGroup } from "effect/rpc";
import { Document } from "#bridge/documents.ts";

export const ApprovalAction = Schema.Union([
  Schema.TaggedStruct("EditDocument", {
    documentId: Schema.String,
    name: Schema.String,
    before: Schema.String,
    after: Schema.String,
  }),
  Schema.TaggedStruct("CreateDocument", { name: Schema.String, text: Schema.String }),
  Schema.TaggedStruct("EditScenario", {
    scenarioId: Schema.String,
    title: Schema.String,
    before: Schema.String,
    after: Schema.String,
  }),
  Schema.TaggedStruct("CreateScenario", { title: Schema.String, text: Schema.String }),
]);
export type ApprovalAction = typeof ApprovalAction.Type;

export const AccessLevel = Schema.Literals(["read", "ask", "edit"]);
export type AccessLevel = typeof AccessLevel.Type;

export const defaultAccessLevel: AccessLevel = "ask";

export const Approval = Schema.Struct({
  id: Schema.String,
  chatId: Schema.String,
  action: ApprovalAction,
});
export type Approval = typeof Approval.Type;

export class ApprovalFailed extends Schema.TaggedError<ApprovalFailed>()("ApprovalFailed", {
  message: Schema.String,
}) {}

export class ApprovalRpcs extends RpcGroup.make(
  Rpc.make("WatchApprovals", { success: Schema.Array(Approval), stream: true }),
  Rpc.make("AnswerApproval", {
    payload: { id: Schema.String, allow: Schema.Boolean },
    error: ApprovalFailed,
  }),
  Rpc.make("WatchAppliedChanges", { success: Document, stream: true }),
  Rpc.make("WatchAccessLevel", { success: AccessLevel, stream: true }),
  Rpc.make("SetAccessLevel", { payload: { level: AccessLevel } }),
) {}
