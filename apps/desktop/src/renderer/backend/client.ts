import { layerClientProtocol } from "@jaquelene/port-rpc/client";
import { Context, Effect, Fiber, Layer, ManagedRuntime, Stream } from "effect";
import { RpcClient, type RpcClientError } from "effect/rpc";
import { connectChannel } from "#bridge/channel.ts";
import { BackendRpcs } from "#bridge/rpc.ts";

type BackendClient = RpcClient.FromGroup<typeof BackendRpcs, RpcClientError.RpcClientError>;

class Backend extends Context.Service<Backend, BackendClient>()("@jaquelene/desktop/Backend") {
  static readonly layer = Layer.effect(Backend)(RpcClient.make(BackendRpcs)).pipe(
    Layer.provide(layerClientProtocol((port) => window.postMessage(connectChannel, "*", [port]))),
  );
}

const runtime = ManagedRuntime.make(Backend.layer);

export function callBackend<A, E>(call: (backend: BackendClient) => Effect.Effect<A, E>) {
  return runtime.runPromise(Effect.flatMap(Backend, call));
}

export function watchBackend<A, E>(watch: (backend: BackendClient) => Stream.Stream<A, E>) {
  const listeners = new Set<() => void>();
  let current: A | undefined;
  let fiber: Fiber.Fiber<void, E> | undefined;

  const run = Stream.unwrap(Effect.map(Backend, watch)).pipe(
    Stream.runForEach((value) =>
      Effect.sync(() => {
        current = value;
        for (const listener of listeners) listener();
      }),
    ),
  );

  return {
    get: () => current,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      fiber ??= runtime.runFork(run);
      return () => {
        listeners.delete(listener);
        if (listeners.size > 0 || !fiber) return;
        runtime.runFork(Fiber.interrupt(fiber));
        fiber = undefined;
      };
    },
  };
}
