import { Schema } from "effect";
import { Rpc, RpcGroup } from "effect/rpc";

export const RecallAmount = Schema.Literals(["small", "medium", "large"]);
export type RecallAmount = typeof RecallAmount.Type;

export const RecallSettings = Schema.Struct({
  enabled: Schema.Boolean,
  amount: RecallAmount,
});
export type RecallSettings = typeof RecallSettings.Type;

export const defaultRecallSettings: RecallSettings = { enabled: true, amount: "medium" };

export class RecallRpcs extends RpcGroup.make(
  Rpc.make("WatchRecallSettings", { success: RecallSettings, stream: true }),
  Rpc.make("SetRecallSettings", { payload: { settings: RecallSettings } }),
) {}
