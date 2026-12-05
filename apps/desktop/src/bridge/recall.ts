import { defineSetting } from "@jaquelene/settings";
import { Schema } from "effect";

export const RecallAmount = Schema.Literals(["small", "medium", "large"]);
export type RecallAmount = typeof RecallAmount.Type;

export const recallSettings = {
  enabled: defineSetting({ key: "campaign.recall.enabled", schema: Schema.Boolean, default: true }),
  amount: defineSetting({ key: "campaign.recall.amount", schema: RecallAmount, default: "medium" }),
};
