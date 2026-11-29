import { Effect, Layer, Queue, Schema, type Scope } from "effect";
import { RpcServer } from "effect/rpc";
import type { FromClientEncoded } from "effect/rpc/RpcMessage";

export interface ServerPort {
  on(event: "message", listener: (event: { data: unknown }) => void): unknown;
  on(event: "close", listener: () => void): unknown;
  postMessage(message: unknown): void;
  start(): void;
  close(): void;
}

export function layerServerProtocol(
  listen: (accept: (port: ServerPort) => void) => Effect.Effect<void, never, Scope.Scope>,
) {
  return Layer.effect(RpcServer.Protocol)(
    RpcServer.Protocol.make(
      Effect.fnUntraced(function* (writeRequest) {
        const ports = new Map<number, ServerPort>();
        const disconnects = yield* Queue.unbounded<number>();
        const inbox = yield* Queue.unbounded<Effect.Effect<unknown>>();
        let nextClientId = 0;

        yield* Effect.addFinalizer(() =>
          Effect.sync(() => {
            for (const port of ports.values()) port.close();
          }),
        );

        yield* Queue.take(inbox).pipe(
          Effect.flatMap((event) => Effect.ignoreCause(event, { log: true })),
          Effect.forever,
          Effect.forkScoped,
        );

        yield* listen((port) => {
          const clientId = nextClientId++;
          ports.set(clientId, port);
          port.on("message", ({ data }) => {
            Queue.offerUnsafe(
              inbox,
              Effect.suspend(() => writeRequest(clientId, data as FromClientEncoded)),
            );
          });
          port.on("close", () => {
            ports.delete(clientId);
            Queue.offerUnsafe(inbox, Queue.offer(disconnects, clientId));
          });
          port.start();
        });

        return {
          disconnects,
          send: (clientId, response) =>
            Effect.sync(() => ports.get(clientId)?.postMessage(response)),
          end: () => Effect.void,
          clientIds: Effect.sync(() => new Set(ports.keys())),
          initialMessage: Effect.succeedNone,
          supportsAck: true,
          supportsTransferables: false,
          supportsSpanPropagation: true,
          supportsNotifications: true,
          codecFor: Schema.toCodecJson,
        };
      }),
    ),
  );
}
