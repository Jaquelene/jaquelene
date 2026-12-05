import { defineSetting } from "@jaquelene/settings";
import { Schema } from "effect";
import { byChatKind } from "#bridge/chats.ts";

export const RecallAmount = Schema.Literals(["small", "medium", "large"]);
export type RecallAmount = typeof RecallAmount.Type;

export const recallSettings = byChatKind((kind) => ({
  enabled: defineSetting({ key: `${kind}.recall.enabled`, schema: Schema.Boolean, default: true }),
  amount: defineSetting({ key: `${kind}.recall.amount`, schema: RecallAmount, default: "medium" }),
}));
