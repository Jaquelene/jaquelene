import { Stream } from "effect";

export function idSetChanges(changes: Stream.Stream<ReadonlyArray<{ readonly id: string }>>) {
  return changes.pipe(
    Stream.map((items) => items.map(({ id }) => id).sort()),
    Stream.changes,
  );
}
