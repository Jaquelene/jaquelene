import { renditionMime } from "@jaquelene/imaging";
import { Effect, Layer } from "effect";
import { protocol } from "electron";
import { assetScheme, isAssetId } from "#bridge/assets.ts";
import { Assets } from "#main/assets/assets.ts";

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

    const respond = Effect.fnUntraced(function* (request: Request) {
      const url = new URL(request.url);
      const assetId = url.hostname;
      if (!isAssetId(assetId)) return new Response(null, { status: 404 });
      const size = Number(url.searchParams.get("size"));
      if (size > 0) {
        const rendition = yield* assets.readRendition(assetId, size);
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
