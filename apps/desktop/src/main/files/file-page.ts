import { Effect, Option, Stream } from "effect";
import type { Entry, EntrySummary } from "#bridge/entries.ts";
import {
  type FilePage,
  type FileQuery,
  type Library,
  needsUsage,
  queryEntries,
} from "#bridge/file-query.ts";
import type { UsageByFile } from "#bridge/files.ts";

const noUsage: UsageByFile = {};

export function createFileQueries(
  library: Stream.Stream<Library>,
  usage: Stream.Stream<UsageByFile>,
) {
  function match(query: FileQuery): Stream.Stream<readonly Entry[]> {
    const usageFor = needsUsage(query) ? usage : Stream.succeed(noUsage);
    return Stream.zipLatest(library, usageFor).pipe(
      Stream.map(([shown, used]) => queryEntries(shown, used, query)),
    );
  }

  return {
    watch: (query: FileQuery, limit: number, reveal: string | null): Stream.Stream<FilePage> =>
      match(query).pipe(
        Stream.map((matched) => {
          const revealAt = matched.findIndex(({ id }) => id === reveal);
          return {
            entries: matched.slice(0, Math.max(limit, revealAt + 1)),
            total: matched.length,
            fileTotal: matched.filter(({ kind }) => kind !== "folder").length,
          };
        }),
      ),
    resolve: (query: FileQuery, except: readonly string[]): Effect.Effect<EntrySummary[]> => {
      const excluded = new Set(except);
      return Stream.runHead(match(query)).pipe(
        Effect.map((matched) =>
          Option.getOrElse(matched, () => []).flatMap(({ kind, id, name }) =>
            excluded.has(id) ? [] : [{ kind, id, name }],
          ),
        ),
      );
    },
  };
}
