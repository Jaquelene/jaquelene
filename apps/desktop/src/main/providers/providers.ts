import { Effect, Layer, Stream } from "effect";
import { type ModelsState, type Provider, ProviderId } from "#bridge/providers.ts";
import { ChatProviders } from "#main/providers/chat-provider.ts";
import { makeOpenRouterProvider } from "#main/providers/openrouter/provider.ts";

export const layerChatProviders = Layer.effect(ChatProviders)(
  Effect.gen(function* () {
    return ChatProviders.of({ openrouter: yield* makeOpenRouterProvider });
  }),
);

export function watchProviders(
  chatProviders: ChatProviders["Service"],
): Stream.Stream<ReadonlyArray<Provider>> {
  const ids = ProviderId.literals;
  const changes = ids.map((id) =>
    Stream.map(chatProviders[id].models, (models) => ({ id, models })),
  );
  const initial = ids.map((id): Provider => ({
    id,
    name: chatProviders[id].name,
    models: { _tag: "Loading" } satisfies ModelsState,
  }));

  return Stream.mergeAll(changes, { concurrency: "unbounded" }).pipe(
    Stream.scan(
      () => initial,
      (providers, { id, models }) =>
        providers.map((provider) => (provider.id === id ? { ...provider, models } : provider)),
    ),
  );
}
