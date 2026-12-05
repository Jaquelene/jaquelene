import { Effect, Layer, Stream } from "effect";
import { type Provider, ProviderId } from "#bridge/providers.ts";
import { ChatProviders } from "#main/providers/chat-provider.ts";
import { makeClaudeProvider } from "#main/providers/claude/provider.ts";
import { makeCodexProvider } from "#main/providers/codex/provider.ts";
import { makeOpenRouterProvider } from "#main/providers/openrouter/provider.ts";

export const layerChatProviders = Layer.effect(ChatProviders)(
  Effect.gen(function* () {
    return ChatProviders.of({
      openrouter: yield* makeOpenRouterProvider,
      codex: yield* makeCodexProvider,
      claude: yield* makeClaudeProvider,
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
