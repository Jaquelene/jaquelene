import { Effect, Stream, SubscriptionRef } from "effect";

export const makeChangeSignals = Effect.map(
  SubscriptionRef.make<ReadonlyMap<string, number>>(new Map()),
  (counts) => ({
    announce: (key: string) =>
      SubscriptionRef.update(counts, (current) =>
        new Map(current).set(key, (current.get(key) ?? 0) + 1),
      ),
    changes: (key: string) =>
      SubscriptionRef.changes(counts).pipe(
        Stream.map((current) => current.get(key) ?? 0),
        Stream.changes,
      ),
  }),
);
