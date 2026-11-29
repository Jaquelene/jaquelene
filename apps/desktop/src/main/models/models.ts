import { listModels } from "@jaquelene/openrouter/models";
import { Context, Effect, Layer, Stream } from "effect";
import { HttpClient } from "effect/http";
import type { ModelsState } from "#bridge/models.ts";
import type { OpenRouterState } from "#bridge/openrouter.ts";
import { OpenRouter } from "#main/providers/openrouter.ts";

function haveSameModels(previous: OpenRouterState, next: OpenRouterState) {
  return (
    previous.zeroDataRetention === next.zeroDataRetention &&
    previous.connection._tag === next.connection._tag &&
    (previous.connection._tag !== "Connected" ||
      next.connection._tag !== "Connected" ||
      previous.connection.keyLabel === next.connection.keyLabel)
  );
}

export class Models extends Context.Service<
  Models,
  { readonly changes: Stream.Stream<ModelsState> }
>()("@jaquelene/desktop/Models") {
  static readonly layer = Layer.effect(Models)(
    Effect.gen(function* () {
      const http = yield* HttpClient.HttpClient;
      const openRouter = yield* OpenRouter;

      const load = Effect.gen(function* () {
        const credentials = yield* openRouter.credentials;
        if (!credentials) return { _tag: "Disconnected" } as const;
        return { _tag: "Ready", models: yield* listModels(credentials) } as const;
      }).pipe(
        Effect.provideService(HttpClient.HttpClient, http),
        Effect.tapError((error) => Effect.logError("Models could not be loaded", error._tag)),
        Effect.orElseSucceed(() => ({ _tag: "Failed" }) as const),
      );

      const loadUntilReady: Stream.Stream<ModelsState> = Stream.fromEffect(load).pipe(
        Stream.flatMap((state) =>
          state._tag === "Failed"
            ? Stream.concat(
                Stream.succeed(state),
                Stream.unwrap(Effect.as(Effect.sleep("10 seconds"), loadUntilReady)),
              )
            : Stream.succeed(state),
        ),
      );

      return Models.of({
        changes: openRouter.changes.pipe(
          Stream.changesWith(haveSameModels),
          Stream.switchMap(({ connection }): Stream.Stream<ModelsState> => {
            switch (connection._tag) {
              case "Checking":
                return Stream.succeed({ _tag: "Loading" });
              case "Connected":
                return Stream.concat(Stream.succeed({ _tag: "Loading" }), loadUntilReady);
              default:
                return Stream.succeed({ _tag: connection._tag });
            }
          }),
        ),
      });
    }),
  );
}
