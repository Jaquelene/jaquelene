import { defineSetting } from "@jaquelene/settings";
import { Schema } from "effect";
import { ModelChoice } from "#bridge/providers.ts";

export const imageModel = defineSetting({
  key: "images.model",
  schema: Schema.NullOr(ModelChoice),
  default: null,
});
