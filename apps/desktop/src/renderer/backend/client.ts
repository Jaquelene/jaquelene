import { layerClientProtocol } from "@jaquelene/port-rpc/client";
import { Context, Effect, Layer, ManagedRuntime, Stream } from "effect";
import { RpcClient, type RpcClientError } from "effect/rpc";
import { connectChannel } from "#bridge/channel.ts";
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

export function watchBackend<A, E>(
  watch: (backend: BackendClient) => Stream.Stream<A, E>,
  onValue: (value: A) => void,
) {
  const fiber = runtime.runFork(
    Effect.flatMap(Backend, (backend) =>
      Stream.runForEach(watch(backend), (value) => Effect.sync(() => onValue(value))),
    ),
  );
  return () => fiber.interruptUnsafe();
}

export function watchBackend<A, E>(
  watch: (backend: BackendClient) => Stream.Stream<A, E>,
  onValue: (value: A) => void,
) {
  const fiber = runtime.runFork(
    Effect.flatMap(Backend, (backend) =>
      Stream.runForEach(watch(backend), (value) => Effect.sync(() => onValue(value))),
    ),
  );
  return () => fiber.interruptUnsafe();
}
