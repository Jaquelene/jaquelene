import { layerClientProtocol } from "@jaquelene/port-rpc/client";
import { Cause, Context, Effect, Layer, ManagedRuntime, Stream } from "effect";
import { RpcClient, type RpcClientError } from "effect/rpc";
import { connectChannel } from "#bridge/channel.ts";
import { loggedCrashName } from "#bridge/log.ts";
import { BackendRpcs } from "#bridge/rpc.ts";

export type BackendClient = RpcClient.FromGroup<typeof BackendRpcs, RpcClientError.RpcClientError>;

class Backend extends Context.Service<Backend, BackendClient>()("@jaquelene/desktop/Backend") {
  static readonly layer = Layer.effect(Backend)(RpcClient.make(BackendRpcs)).pipe(
    Layer.provide(layerClientProtocol((port) => window.postMessage(connectChannel, "*", [port]))),
  );
}

const runtime = ManagedRuntime.make(Backend.layer);

export function callBackend<A, E>(
  call: (backend: BackendClient) => Effect.Effect<A, E>,
  signal?: AbortSignal,
) {
  return runtime.runPromise(Effect.flatMap(Backend, call), { signal });
}

export function readBackend<A, E>(
  watch: (backend: BackendClient) => Stream.Stream<A, E>,
  signal?: AbortSignal,
) {
  return callBackend(
    (backend) => Effect.flatMap(Stream.runHead(watch(backend)), (head) => Effect.fromOption(head)),
    signal,
  );
}

function causeChain(error: unknown) {
  const chain = [error];
  let cause = error instanceof Error ? error.cause : undefined;
  while (cause !== undefined && !chain.includes(cause)) {
    chain.push(cause);
    cause = cause instanceof Error ? cause.cause : undefined;
  }
  return chain;
}

function describeError(error: unknown) {
  return causeChain(error)
    .map((link) =>
      link instanceof Error ? (link.stack ?? `${link.name}: ${link.message}`) : String(link),
    )
    .join("\nCaused by: ");
}

function isLoggedCrash(error: unknown) {
  return causeChain(error).some((link) => link instanceof Error && link.name === loggedCrashName);
}

export function logError(error: unknown) {
  console.error(error);
  if (isLoggedCrash(error)) return;
  callBackend((backend) => backend.LogError({ message: describeError(error) })).catch(
    () => undefined,
  );
}

export function watchBackend<A, E>(
  watch: (backend: BackendClient) => Stream.Stream<A, E>,
  onValue: (value: A) => void,
  onFailure: () => void,
) {
  const fiber = runtime.runFork(
    Effect.flatMap(Backend, (backend) =>
      Stream.runForEach(watch(backend), (value) => Effect.sync(() => onValue(value))),
    ).pipe(
      Effect.tapCause((cause) =>
        Cause.hasInterruptsOnly(cause)
          ? Effect.void
          : Effect.sync(() => {
              logError(Cause.squash(cause));
              onFailure();
            }),
      ),
    ),
  );
  return () => fiber.interruptUnsafe();
}
