import type { Redacted } from "effect";

export interface Account {
  readonly key: Redacted.Redacted;
  readonly zeroDataRetention: boolean;
}

export function providerPreferences({ zeroDataRetention }: Account) {
  return { data_collection: "deny", ...(zeroDataRetention && { zdr: true }) };
}
