import { layerClientProtocol } from "@jaquelene/port-rpc/client";
import { Context, Effect, Layer, ManagedRuntime } from "effect";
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
