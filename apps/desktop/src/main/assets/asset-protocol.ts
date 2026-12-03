import { Effect, Layer } from "effect";
import { protocol } from "electron";
import { assetScheme } from "#bridge/assets.ts";
import { Assets } from "#main/assets/assets.ts";

const assetIdPattern = /^[0-9a-f]{64}$/;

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
      const assetId = new URL(request.url).hostname;
      const asset = assetIdPattern.test(assetId) ? yield* assets.read(assetId) : null;
      if (!asset) return new Response(null, { status: 404 });
      return new Response(new Uint8Array(asset.data), {
        headers: {
          "content-type": asset.mime,
          "cache-control": "max-age=31536000, immutable",
          "x-content-type-options": "nosniff",
        },
      });
    });

    yield* Effect.acquireRelease(
      Effect.sync(() => protocol.handle(assetScheme, (request) => runPromise(respond(request)))),
      () => Effect.sync(() => protocol.unhandle(assetScheme)),
    );
  }),
);
