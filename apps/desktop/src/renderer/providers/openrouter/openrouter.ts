import type { Effect } from "effect";
import { useState } from "react";
import { OpenRouterError, type OpenRouterProblem } from "#bridge/openrouter.ts";
import { providerNames } from "#bridge/providers.ts";
import { type BackendClient, callBackend } from "#renderer/backend/client.ts";
import { createLiveValue } from "#renderer/backend/live-value.ts";

export const openRouterBrand = { id: "openrouter", name: providerNames.openrouter } as const;

export const openRouter = createLiveValue((backend) => backend.WatchOpenRouter());

export const problemMessages: Record<OpenRouterProblem, string> = {
  InvalidKey: "OpenRouter doesn’t accept this key.",
  ManagementKey: "This is a management key, which can’t be used for chats. Use an API key instead.",
  CheckFailed: "Couldn’t check the key with OpenRouter.",
  StorageFailed: "Couldn’t access saved data on this computer.",
};

export function useOpenRouterAction(failureMessage: string) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();

  async function run<E>(
    call: (backend: BackendClient) => Effect.Effect<void, E>,
    signal?: AbortSignal,
  ) {
    setPending(true);
    setError(undefined);
    try {
      await callBackend(call, signal);
      return true;
    } catch (cause) {
      setError(cause instanceof OpenRouterError ? problemMessages[cause.problem] : failureMessage);
      return false;
    } finally {
      setPending(false);
    }
  }

  return { pending, error, run };
}
