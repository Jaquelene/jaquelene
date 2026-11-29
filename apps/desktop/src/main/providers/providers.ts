import { Effect, Layer, Record, Stream } from "effect";
import { type Provider, ProviderId } from "#bridge/providers.ts";
import { ChatProviders } from "#main/providers/chat-provider.ts";
import { makeOpenRouterProvider } from "#main/providers/openrouter/provider.ts";
import { recordUsage } from "#main/providers/record-usage.ts";
import { UsageStore } from "#main/usage/usage-store.ts";

export const layerChatProviders = Layer.effect(ChatProviders)(
  Effect.gen(function* () {
    const usageStore = yield* UsageStore;
    const chatProviders = { openrouter: yield* makeOpenRouterProvider };
    return ChatProviders.of(
      Record.map(chatProviders, (chatProvider, id) => recordUsage(usageStore, id, chatProvider)),
    );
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
    models: { _tag: "Loading" },
  }));

  return Stream.mergeAll(changes, { concurrency: "unbounded" }).pipe(
    Stream.scan(
      () => initial,
      (providers, { id, models }) =>
        providers.map((provider) => (provider.id === id ? { ...provider, models } : provider)),
    ),
  );
}
