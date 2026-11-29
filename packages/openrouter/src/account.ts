import type { Redacted } from "effect";

export interface Account {
  readonly key: Redacted.Redacted;
  readonly zeroDataRetention: boolean;
}
