import { Effect, Stream } from "effect";
import type { Asset, UsageByAsset } from "#bridge/assets.ts";
import { type ImagePage, type ImageQuery, needsUsage, queryImages } from "#bridge/image-query.ts";

export function watchImagePage<E, R>(
  changes: Stream.Stream<ReadonlyArray<Asset>>,
  findUsage: Effect.Effect<UsageByAsset, E, R>,
  query: ImageQuery,
  limit: number,
): Stream.Stream<ImagePage, E, R> {
  const usageFor = needsUsage(query) ? findUsage : Effect.succeed({});
  return changes.pipe(
    Stream.mapEffect((images) =>
      Effect.map(usageFor, (usage) => {
        const matched = queryImages(images, usage, query);
        return { images: matched.slice(0, limit), total: matched.length };
      }),
    ),
  );
}
