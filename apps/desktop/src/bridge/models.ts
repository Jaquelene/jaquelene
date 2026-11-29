import { Schema } from "effect";
import { Rpc, RpcGroup } from "effect/rpc";

export const Model = Schema.Struct({
  id: Schema.String,
  name: Schema.String,
  contextLength: Schema.Number,
  promptPrice: Schema.Number,
  completionPrice: Schema.Number,
});
export type Model = typeof Model.Type;

export const ModelsState = Schema.Union([
  Schema.TaggedStruct("Loading", {}),
  Schema.TaggedStruct("Disconnected", {}),
  Schema.TaggedStruct("Failed", {}),
  Schema.TaggedStruct("Ready", { models: Schema.Array(Model) }),
]);
export type ModelsState = typeof ModelsState.Type;

export class ModelRpcs extends RpcGroup.make(
  Rpc.make("WatchModels", { success: ModelsState, stream: true }),
) {}
