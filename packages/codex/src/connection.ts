import { Deferred, Effect, Option, PubSub, Schema, type Scope, Stream } from "effect";
import { ChildProcess, ChildProcessSpawner } from "effect/process";
import { CodexError } from "./error.ts";
import { type Method, Message, Notification, type Result, results } from "./protocol.ts";

const minimumVersion = [0, 173, 0];
const startupTimeout = "30 seconds";

export interface ServerOptions {
  readonly command: string;
  readonly cwd: string;
  readonly env?: Record<string, string | undefined>;
}

export type ServerEvent = Notification | { readonly _tag: "Closed" };

export interface Connection {
  readonly cwd: string;
  readonly isOpen: () => boolean;
  readonly request: <M extends Method>(
    method: M,
    params: object,
  ) => Effect.Effect<Result<M>, CodexError>;
  readonly subscribe: Effect.Effect<PubSub.Subscription<ServerEvent>, never, Scope.Scope>;
}

const decodeMessage = Schema.decodeUnknownOption(Message);
const decodeNotification = Schema.decodeUnknownOption(Notification);

function isSupported(userAgent: string) {
  const version = /\/(\d+)\.(\d+)\.(\d+)/.exec(userAgent)?.slice(1).map(Number) ?? [];
  const difference = minimumVersion.map((part, index) => (version[index] ?? -1) - part);
  return (difference.find((part) => part !== 0) ?? 0) >= 0;
}

export const connect = Effect.fnUntraced(function* ({ command, cwd, env }: ServerOptions) {
  const spawner = yield* ChildProcessSpawner.ChildProcessSpawner;
  const events = yield* PubSub.unbounded<ServerEvent>();
  const pending = new Map<number, Deferred.Deferred<unknown, CodexError>>();
  const input = yield* PubSub.unbounded<string>();
  const inputs = yield* PubSub.subscribe(input);
  let open = true;
  let nextId = 0;

  const send = (message: object) => PubSub.publish(input, `${JSON.stringify(message)}\n`);

  const server = yield* spawner
    .spawn(
      ChildProcess.make(command, ["app-server"], {
        cwd,
        env,
        extendEnv: env === undefined,
        stdin: Stream.encodeText(Stream.fromSubscription(inputs)),
        stderr: "ignore",
      }),
    )
    .pipe(
      Effect.mapError(
        (error) =>
          new CodexError({
            reason: error.reason._tag === "NotFound" ? "NotInstalled" : "Failed",
            detail: error.message,
          }),
      ),
    );

  const route = Effect.fnUntraced(function* (line: string) {
    const message = Option.getOrUndefined(decodeMessage(line));
    if (!message) return;
    const { id, method, params, result, error } = message;
    if (method !== undefined && id !== undefined) {
      return yield* send({ id, error: { code: -32601, message: "Unsupported request" } });
    }
    if (method !== undefined) {
      const notification = decodeNotification({ _tag: method, ...(params as object) });
      if (Option.isSome(notification)) yield* PubSub.publish(events, notification.value);
      return;
    }
    const waiting = typeof id === "number" && pending.get(id);
    if (!waiting) return;
    pending.delete(id);
    yield* error
      ? Deferred.fail(waiting, new CodexError({ reason: "Failed", detail: error.message }))
      : Deferred.succeed(waiting, result);
  });

  const close = Effect.suspend(() => {
    open = false;
    const waiting = [...pending.values()];
    pending.clear();
    return Effect.andThen(
      Effect.forEach(waiting, (deferred) =>
        Deferred.fail(deferred, new CodexError({ reason: "Stopped" })),
      ),
      PubSub.publish(events, { _tag: "Closed" }),
    );
  });

  yield* server.stdout.pipe(
    Stream.decodeText,
    Stream.splitLines,
    Stream.runForEach(route),
    Effect.ignore,
    Effect.andThen(close),
    Effect.forkScoped,
  );

  const request = <M extends Method>(method: M, params: object) =>
    Effect.gen(function* () {
      if (!open) return yield* new CodexError({ reason: "Stopped" });
      const id = nextId++;
      const deferred = yield* Deferred.make<unknown, CodexError>();
      pending.set(id, deferred);
      yield* send({ id, method, params });
      const result = yield* Deferred.await(deferred).pipe(
        Effect.onInterrupt(() => Effect.sync(() => pending.delete(id))),
      );
      return yield* Schema.decodeUnknownEffect(results[method])(result).pipe(
        Effect.mapError((error) => new CodexError({ reason: "Failed", detail: error.message })),
      );
    });

  const { userAgent } = yield* request("initialize", {
    clientInfo: { name: "jaquelene", title: "Jaquelene", version: "1" },
    capabilities: { experimentalApi: false, requestAttestation: false },
  }).pipe(
    Effect.timeoutOrElse({
      duration: startupTimeout,
      orElse: () => Effect.fail(new CodexError({ reason: "Unavailable" })),
    }),
  );
  if (!isSupported(userAgent)) return yield* new CodexError({ reason: "Outdated" });
  yield* send({ method: "initialized" });

  const connection: Connection = {
    cwd,
    isOpen: () => open,
    request,
    subscribe: PubSub.subscribe(events),
  };
  return connection;
});
