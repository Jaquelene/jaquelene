import { Effect, Layer, Stream } from "effect";
import { type Provider, ProviderId } from "#bridge/providers.ts";
import { ChatProviders } from "#main/providers/chat-provider.ts";
import { makeClaudeProvider } from "#main/providers/claude/provider.ts";
import { makeCodexProvider } from "#main/providers/codex/provider.ts";
import { makeOpenRouterProvider } from "#main/providers/openrouter/provider.ts";
import { recordUsage } from "#main/providers/record-usage.ts";
import { UsageStore } from "#main/usage/usage-store.ts";

export const layerChatProviders = Layer.effect(ChatProviders)(
  Effect.gen(function* () {
    const usageStore = yield* UsageStore;
    return ChatProviders.of({
      openrouter: recordUsage(usageStore, "openrouter", yield* makeOpenRouterProvider),
      codex: recordUsage(usageStore, "codex", yield* makeCodexProvider),
      claude: recordUsage(usageStore, "claude", yield* makeClaudeProvider),
    });
  }),
);

export function watchProviders(
  chatProviders: ChatProviders["Service"],
): Stream.Stream<ReadonlyArray<Provider>> {
  const ids = ProviderId.literals;
  return Stream.zipLatestAll(
    ...ids.map((id) =>
      Stream.map(chatProviders[id].models, (models) => ({
        id,
        name: chatProviders[id].name,
        models,
      })),
    ),
  );
}
