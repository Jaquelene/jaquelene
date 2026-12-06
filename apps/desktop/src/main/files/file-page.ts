import { Effect, Option, Stream } from "effect";
import type { EntrySummary } from "#bridge/entries.ts";
import {
  type FilePage,
  type FileQuery,
  type Library,
  needsUsage,
  queryEntries,
} from "#bridge/file-query.ts";
import type { UsageByFile } from "#bridge/files.ts";

export function createFileQueries<E, R>(
  library: Stream.Stream<Library>,
  findUsage: Effect.Effect<UsageByFile, E, R>,
) {
  function match(shown: Library, query: FileQuery) {
    const usageFor = needsUsage(query) ? findUsage : Effect.succeed({});
    return Effect.map(usageFor, (usage) => queryEntries(shown, usage, query));
  }

  return {
    watch: (
      query: FileQuery,
      limit: number,
      reveal: string | null,
    ): Stream.Stream<FilePage, E, R> =>
      library.pipe(
        Stream.mapEffect((shown) => match(shown, query)),
        Stream.map((matched) => {
          const revealAt = matched.findIndex(({ id }) => id === reveal);
          return {
            entries: matched.slice(0, Math.max(limit, revealAt + 1)),
            total: matched.length,
            fileTotal: matched.filter(({ kind }) => kind !== "folder").length,
          };
        }),
      ),
    resolve: (query: FileQuery, except: readonly string[]): Effect.Effect<EntrySummary[], E, R> => {
      const excluded = new Set(except);
      return Stream.runHead(library).pipe(
        Effect.flatMap((shown) =>
          match(
            Option.getOrElse(shown, () => ({ folders: [], files: [] })),
            query,
          ),
        ),
        Effect.map((matched) =>
          matched.flatMap(({ kind, id, name }) => (excluded.has(id) ? [] : [{ kind, id, name }])),
        ),
      );
    },
  };
}
