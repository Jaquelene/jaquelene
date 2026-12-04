import { Effect, Option, Stream } from "effect";
import type { Asset, NamedAsset, UsageByAsset } from "#bridge/assets.ts";
import { type ImagePage, type ImageQuery, needsUsage, queryImages } from "#bridge/image-query.ts";

export function createImageQueries<E, R>(
  changes: Stream.Stream<ReadonlyArray<Asset>>,
  findUsage: Effect.Effect<UsageByAsset, E, R>,
) {
  function match(images: readonly Asset[], query: ImageQuery) {
    const usageFor = needsUsage(query) ? findUsage : Effect.succeed({});
    return Effect.map(usageFor, (usage) => queryImages(images, usage, query));
  }

  return {
    watch: (
      query: ImageQuery,
      limit: number,
      reveal: string | null,
    ): Stream.Stream<ImagePage, E, R> =>
      changes.pipe(
        Stream.mapEffect((images) => match(images, query)),
        Stream.map((matched) => {
          const revealAt = matched.findIndex(({ id }) => id === reveal);
          return { images: matched.slice(0, Math.max(limit, revealAt + 1)), total: matched.length };
        }),
      ),
    resolve: (query: ImageQuery, except: readonly string[]): Effect.Effect<NamedAsset[], E, R> => {
      const excluded = new Set(except);
      return Stream.runHead(changes).pipe(
        Effect.flatMap((images) =>
          match(
            Option.getOrElse(images, () => []),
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
