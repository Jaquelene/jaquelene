import { listModels } from "@jaquelene/openrouter/models";
import { Context, Effect, FiberHandle, Layer, Schedule, Stream, SubscriptionRef } from "effect";
import { HttpClient } from "effect/http";
import type { ModelsState } from "#bridge/models.ts";
import type { OpenRouterConnection } from "#bridge/openrouter.ts";
import { OpenRouter } from "#main/providers/openrouter.ts";

const retryInterval = "10 seconds";

export class Models extends Context.Service<
  Models,
  { readonly changes: Stream.Stream<ModelsState> }
>()("@jaquelene/desktop/Models") {
  static readonly layer = Layer.effect(Models)(
    Effect.gen(function* () {
      const http = yield* HttpClient.HttpClient;
      const openRouter = yield* OpenRouter;
      const updating = yield* FiberHandle.make();
      const state = yield* SubscriptionRef.make<ModelsState>({ _tag: "Loading" });

      const load = Effect.gen(function* () {
        const account = yield* openRouter.account;
        if (!account) return { _tag: "Disconnected" } as const;
        return { _tag: "Ready", models: yield* listModels(account) } as const;
      }).pipe(
        Effect.provideService(HttpClient.HttpClient, http),
        Effect.tapError((error) => Effect.logError("Models could not be loaded", error._tag)),
        Effect.orElseSucceed(() => ({ _tag: "Failed" }) as const),
        Effect.tap((loaded) => SubscriptionRef.set(state, loaded)),
      );

      const update = Effect.fnUntraced(function* (connection: OpenRouterConnection) {
        if (connection._tag === "Disconnected") {
          return yield* SubscriptionRef.set(state, { _tag: "Disconnected" });
        }
        if (connection._tag === "Failed" && connection.problem !== "CheckFailed") {
          return yield* SubscriptionRef.set(state, { _tag: "Failed" });
        }
        yield* SubscriptionRef.set(state, { _tag: "Loading" });
        if (connection._tag === "Checking") return;
        yield* Effect.repeat(load, {
          schedule: Schedule.spaced(retryInterval),
          while: (loaded) => loaded._tag === "Failed",
        });
      });

      const keepUpdated = openRouter.changes.pipe(
        Stream.changes,
        Stream.switchMap(({ connection }) => Stream.fromEffectDrain(update(connection))),
        Stream.runDrain,
      );

      return Models.of({
        changes: Stream.unwrap(
          FiberHandle.run(updating, keepUpdated, { onlyIfMissing: true }).pipe(
            Effect.as(SubscriptionRef.changes(state)),
          ),
        ),
      });
    }),
  );
}
