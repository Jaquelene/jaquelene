import { Effect, Option, Stream } from "effect";
import { type FilePage, type FileQuery, needsUsage, queryFiles } from "#bridge/file-query.ts";
import { type NamedFile, type UsageByFile } from "#bridge/files.ts";
import type { ImageFile } from "#bridge/images.ts";

export function createFileQueries<E, R>(
  changes: Stream.Stream<ReadonlyArray<ImageFile>>,
  findUsage: Effect.Effect<UsageByFile, E, R>,
) {
  function match(files: readonly ImageFile[], query: FileQuery) {
    const usageFor = needsUsage(query) ? findUsage : Effect.succeed({});
    return Effect.map(usageFor, (usage) => queryFiles(files, usage, query));
  }

  return {
    watch: (
      query: FileQuery,
      limit: number,
      reveal: string | null,
    ): Stream.Stream<FilePage, E, R> =>
      changes.pipe(
        Stream.mapEffect((files) => match(files, query)),
        Stream.map((matched) => {
          const revealAt = matched.findIndex(({ id }) => id === reveal);
          return { files: matched.slice(0, Math.max(limit, revealAt + 1)), total: matched.length };
        }),
      ),
    resolve: (query: FileQuery, except: readonly string[]): Effect.Effect<NamedFile[], E, R> => {
      const excluded = new Set(except);
      return Stream.runHead(changes).pipe(
        Effect.flatMap((files) =>
          match(
            Option.getOrElse(files, () => []),
            query,
          ),
        ),
        Effect.map((matched) =>
          matched.flatMap(({ id, name }) => (excluded.has(id) ? [] : [{ id, name }])),
        ),
      );
    },
  };
}
