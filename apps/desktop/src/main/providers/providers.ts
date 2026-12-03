import { Effect, Layer, Record, Stream } from "effect";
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
    const chatProviders = {
      openrouter: yield* makeOpenRouterProvider,
      codex: yield* makeCodexProvider,
      claude: yield* makeClaudeProvider,
    };
    return ChatProviders.of(
      Record.map(chatProviders, (chatProvider, id) => recordUsage(usageStore, id, chatProvider)),
    );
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
        kind: chatProviders[id].kind,
        models,
      })),
    ),
  );
}
