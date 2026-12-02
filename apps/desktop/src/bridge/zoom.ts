import { Schema } from "effect";

export const ZoomStep = Schema.Literals(["in", "out", "reset"]);
export type ZoomStep = typeof ZoomStep.Type;
