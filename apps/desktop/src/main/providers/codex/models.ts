import type { CodexClient, CodexErrorReason, CodexModel } from "@jaquelene/codex/client";
import { Effect, FiberHandle, Schedule, Stream, SubscriptionRef } from "effect";
import { Effort, type Model, type ModelsState } from "#bridge/providers.ts";

const retryInterval = "10 seconds";

const signInMessage = "Sign in to Codex by running “codex login” in Terminal";

const actionMessages: Partial<Record<CodexErrorReason, string>> = {
  NotInstalled: "Install Codex to use your ChatGPT plan",
  Outdated: "Update Codex to use its models",
  SignedOut: signInMessage,
};

function toModel({ id, name, efforts, acceptsImages }: CodexModel): Model {
  const supported = Effort.literals.filter((effort) => efforts.includes(effort));
  return {
    id,
    maker: { id: "openai", name: "OpenAI" },
    name,
    contextLength: null,
    pricing: { _tag: "Subscription" },
    capabilities: [
      ...(acceptsImages ? (["vision"] as const) : []),
      ...(supported.length > 0 ? (["reasoning"] as const) : []),
      "tools",
      "imageGeneration",
      "agent",
    ],
    efforts: supported,
  };
}

export const makeCodexModels = Effect.fnUntraced(function* (client: Effect.Effect<CodexClient>) {
  const updating = yield* FiberHandle.make();
  const state = yield* SubscriptionRef.make<ModelsState>({ _tag: "Loading" });

  const load = Effect.gen(function* () {
    const { isSignedIn, listModels } = yield* client;
    if (!(yield* isSignedIn)) return { _tag: "ActionNeeded", message: signInMessage } as const;
    const models = yield* listModels;
    return { _tag: "Ready", models: models.map(toModel) } as const;
  }).pipe(
    Effect.catch(({ reason }) => {
      const message = actionMessages[reason];
      return Effect.succeed<ModelsState>(
        message ? { _tag: "ActionNeeded", message } : { _tag: "Failed" },
      );
    }),
  );

  const keepUpdated = load.pipe(
    Effect.tap((loaded) => SubscriptionRef.set(state, loaded)),
    Effect.repeat({
      schedule: Schedule.spaced(retryInterval),
      while: (loaded) => loaded._tag !== "Ready",
    }),
  );

  return Stream.unwrap(
    FiberHandle.run(updating, keepUpdated, { onlyIfMissing: true }).pipe(
      Effect.as(SubscriptionRef.changes(state)),
    ),
  );
});
