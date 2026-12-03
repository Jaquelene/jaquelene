import { createRenditionCache, renditionMime } from "@jaquelene/imaging";
import { Effect, Layer } from "effect";
import { protocol } from "electron";
import { assetScheme } from "#bridge/assets.ts";
import { Assets } from "#main/assets/assets.ts";
import { logFailure } from "#main/log.ts";
import { dataPath } from "#main/storage/data-file.ts";

const assetIdPattern = /^[0-9a-f]{64}$/;
const renditionCacheLimit = 1024 ** 3;
const cacheHeaders = {
  "cache-control": "max-age=31536000, immutable",
  "x-content-type-options": "nosniff",
};

export function registerAssetScheme() {
  protocol.registerSchemesAsPrivileged([
    { scheme: assetScheme, privileges: { standard: true, secure: true, supportFetchAPI: true } },
  ]);
}

export const layerAssetProtocol = Layer.effectDiscard(
  Effect.gen(function* () {
    const assets = yield* Assets;
    const runPromise = Effect.runPromiseWith(yield* Effect.context());
    const renditions = createRenditionCache({
      directory: dataPath("ImageCache"),
      limitBytes: renditionCacheLimit,
    });

    yield* Effect.forkScoped(
      Effect.tryPromise(renditions.prune).pipe(
        Effect.catch((error) => logFailure("Couldn't prune the image cache", error)),
      ),
    );

    const readSource = (assetId: string) => () =>
      runPromise(assets.read(assetId)).then((asset) => asset?.data ?? null);

    const respond = Effect.fnUntraced(function* (request: Request) {
      const url = new URL(request.url);
      const assetId = url.hostname;
      if (!assetIdPattern.test(assetId)) return new Response(null, { status: 404 });
      const size = Number(url.searchParams.get("size"));
      if (size > 0) {
        const rendition = yield* Effect.promise(() =>
          renditions.resolve(assetId, size, readSource(assetId)).catch(() => null),
        );
        if (!rendition) return new Response(null, { status: 404 });
        return new Response(rendition, {
          headers: { "content-type": renditionMime, ...cacheHeaders },
        });
      }
      const asset = yield* assets.read(assetId);
      if (!asset) return new Response(null, { status: 404 });
      return new Response(asset.data, { headers: { "content-type": asset.mime, ...cacheHeaders } });
    });

    yield* Effect.acquireRelease(
      Effect.sync(() => protocol.handle(assetScheme, (request) => runPromise(respond(request)))),
      () => Effect.sync(() => protocol.unhandle(assetScheme)),
    );
  }),
);
