import { renditionMime } from "@jaquelene/imaging";
import { Effect, Layer } from "effect";
import { protocol } from "electron";
import { assetScheme } from "#bridge/assets.ts";
import { ImageStore } from "#main/files/image-store.ts";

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
    const imageStore = yield* ImageStore;
    const runPromise = Effect.runPromiseWith(yield* Effect.context());

    const respond = Effect.fnUntraced(function* (request: Request) {
      const url = new URL(request.url);
      const assetId = url.hostname;
      const size = Number(url.searchParams.get("size"));
      if (size > 0) {
        const rendition = yield* imageStore.readRendition(assetId, size);
        if (!rendition) return new Response(null, { status: 404 });
        return new Response(rendition, {
          headers: { "content-type": renditionMime, ...cacheHeaders },
        });
      }
      const asset = yield* imageStore.read(assetId);
      if (!asset) return new Response(null, { status: 404 });
      return new Response(asset.data, { headers: { "content-type": asset.mime, ...cacheHeaders } });
    });

    yield* Effect.acquireRelease(
      Effect.sync(() => protocol.handle(assetScheme, (request) => runPromise(respond(request)))),
      () => Effect.sync(() => protocol.unhandle(assetScheme)),
    );
  }),
);
