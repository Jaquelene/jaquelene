import { renditionMime } from "@jaquelene/imaging";
import { Effect, Layer } from "effect";
import { protocol } from "electron";
import { imageScheme } from "#bridge/images.ts";
import { ImageStore } from "#main/files/image-store.ts";

const cacheHeaders = {
  "cache-control": "max-age=31536000, immutable",
  "x-content-type-options": "nosniff",
};

export function registerImageScheme() {
  protocol.registerSchemesAsPrivileged([
    { scheme: imageScheme, privileges: { standard: true, secure: true, supportFetchAPI: true } },
  ]);
}

export const layerImageProtocol = Layer.effectDiscard(
  Effect.gen(function* () {
    const imageStore = yield* ImageStore;
    const runPromise = Effect.runPromiseWith(yield* Effect.context());

    const respond = Effect.fnUntraced(function* (request: Request) {
      const url = new URL(request.url);
      const id = url.hostname;
      const size = Number(url.searchParams.get("size"));
      if (size > 0) {
        const rendition = yield* imageStore.readRendition(id, size);
        if (!rendition) return new Response(null, { status: 404 });
        return new Response(rendition, {
          headers: { "content-type": renditionMime, ...cacheHeaders },
        });
      }
      const image = yield* imageStore.read(id);
      if (!image) return new Response(null, { status: 404 });
      return new Response(image.data, { headers: { "content-type": image.mime, ...cacheHeaders } });
    });

    yield* Effect.acquireRelease(
      Effect.sync(() => protocol.handle(imageScheme, (request) => runPromise(respond(request)))),
      () => Effect.sync(() => protocol.unhandle(imageScheme)),
    );
  }),
);
