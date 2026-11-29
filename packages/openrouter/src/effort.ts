import { Schema } from "effect";

export const Effort = Schema.Literals(["none", "minimal", "low", "medium", "high", "xhigh", "max"]);
export type Effort = typeof Effort.Type;
