import { Effect, Layer, Queue, Schema } from "effect";
import { RpcClient, RpcClientError } from "effect/rpc";
import type { FromServerEncoded } from "effect/rpc/RpcMessage";

const disconnected = new RpcClientError.RpcClientError({
  reason: new RpcClientError.RpcClientDefect({
    message: "The connection closed",
    cause: undefined,
  }),
});

export function layerClientProtocol(connect: (port: MessagePort) => void) {
  return Layer.effect(RpcClient.Protocol)(
    RpcClient.Protocol.make(
      Effect.fnUntraced(function* (writeResponse, clientIds) {
        const { port1: port, port2: serverPort } = new MessageChannel();
        const inbox = yield* Queue.unbounded<FromServerEncoded>();
        let open = true;

        yield* Effect.addFinalizer(() => Effect.sync(() => port.close()));

        yield* Queue.take(inbox).pipe(
          Effect.flatMap((response) =>
            Effect.forEach(clientIds, (clientId) => writeResponse(clientId, response), {
              discard: true,
            }),
          ),
          Effect.forever,
          Effect.forkScoped,
        );

        port.addEventListener("message", ({ data }) => {
          Queue.offerUnsafe(inbox, data as FromServerEncoded);
        });
        port.addEventListener("close", () => {
          open = false;
          Queue.offerUnsafe(inbox, { _tag: "ClientProtocolError", error: disconnected });
        });
        port.start();
        connect(serverPort);

        return {
          send: (_clientId, request) =>
            Effect.suspend(() => {
              if (!open) return Effect.fail(disconnected);
              port.postMessage(request);
              return Effect.void;
            }),
          supportsAck: true,
          supportsTransferables: false,
          codecFor: Schema.toCodecJson,
        };
      }),
    ),
  );
}
