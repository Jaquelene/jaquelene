import type { EventEmitter } from "node:events";
import { Context, Effect, Layer, Queue, Stream, SubscriptionRef } from "effect";
import { app, autoUpdater as nativeUpdater } from "electron";
import electronUpdater, { type ProgressInfo } from "electron-updater";
import { UpdateStatus, type Updates } from "#bridge/updates.ts";

const checkInterval = "15 minutes";
const minCheckGap = "5 minutes";

const isUpdating = UpdateStatus.isAnyOf(["Downloading", "Ready"]);
const isDownloadable = UpdateStatus.isAnyOf(["Available", "DownloadFailed", "InstallFailed"]);

interface UpdaterService {
  readonly updates: Stream.Stream<typeof Updates.Type>;
  readonly check: Effect.Effect<void>;
  readonly download: Effect.Effect<void>;
  readonly install: Effect.Effect<void>;
}

function fromEvent<A = void>(emitter: Pick<EventEmitter, "on" | "off">, event: string) {
  return Stream.callback<A>((queue) =>
    Effect.acquireRelease(
      Effect.sync(() => {
        const listener = (value: A) => Queue.offerUnsafe(queue, value);
        emitter.on(event, listener);
        return listener;
      }),
      (listener) => Effect.sync(() => emitter.off(event, listener)),
    ),
  );
}

function logFailure(message: string, error: unknown) {
  return Effect.logError(`${message}: ${String(error).split("\n", 1)[0]}`);
}

function withInstalledVersion(status: UpdateStatus) {
  return { installedVersion: app.getVersion(), status };
}

const makeUpdater = Effect.gen(function* () {
  const { autoUpdater } = electronUpdater;
  autoUpdater.autoDownload = false;
  autoUpdater.logger = null;

  const scope = yield* Effect.scope;
  const status = yield* SubscriptionRef.make<UpdateStatus>({ _tag: "UpToDate" });
  let latestVersion: string | undefined;

  const requestUpdate = Effect.tryPromise({
    try: () => autoUpdater.checkForUpdates(),
    catch: (error) => error,
  }).pipe(
    Effect.map((result) => (result?.isUpdateAvailable ? result.updateInfo.version : undefined)),
  );

  const check = Effect.gen(function* () {
    const previous = yield* SubscriptionRef.get(status);
    if (previous._tag === "Checking" || isUpdating(previous)) return;
    if (!isDownloadable(previous)) yield* SubscriptionRef.set(status, { _tag: "Checking" });

    const version = yield* requestUpdate;
    latestVersion = version ?? latestVersion;
    yield* SubscriptionRef.update(status, (current): UpdateStatus => {
      if (isUpdating(current)) return current;
      if (!version) return { _tag: "UpToDate" };
      if (isDownloadable(current) && current.version === version) return current;
      return { _tag: "Available", version };
    });
  }).pipe(
    Effect.catch((error) =>
      Effect.andThen(
        logFailure("Couldn't check for updates", error),
        SubscriptionRef.update(status, (current): UpdateStatus =>
          current._tag === "Checking" ? { _tag: "CheckFailed" } : current,
        ),
      ),
    ),
  );

  const download = Effect.gen(function* () {
    if (!latestVersion || !isDownloadable(yield* SubscriptionRef.get(status))) return;
    yield* SubscriptionRef.set(status, {
      _tag: "Downloading",
      version: latestVersion,
      progress: 0,
    });
    yield* Effect.tryPromise({
      try: () => autoUpdater.downloadUpdate(),
      catch: (error) => error,
    });
  }).pipe(
    Effect.catch((error) =>
      Effect.gen(function* () {
        const current = yield* SubscriptionRef.get(status);
        if (current._tag !== "Downloading") return;
        yield* SubscriptionRef.set(status, { _tag: "DownloadFailed", version: current.version });
        yield* logFailure("Couldn't download the update", error);
      }),
    ),
  );

  const install = Effect.gen(function* () {
    const { _tag } = yield* SubscriptionRef.get(status);
    if (_tag === "Ready") autoUpdater.quitAndInstall();
  });

  yield* Stream.mergeAll(
    [
      fromEvent<ProgressInfo>(autoUpdater, "download-progress").pipe(
        Stream.mapEffect(({ percent }) =>
          SubscriptionRef.update(status, (current) =>
            current._tag === "Downloading" ? { ...current, progress: percent / 100 } : current,
          ),
        ),
      ),
      fromEvent(nativeUpdater, "update-downloaded").pipe(
        Stream.mapEffect(() =>
          SubscriptionRef.update(status, (current): UpdateStatus =>
            current._tag === "Downloading" ? { _tag: "Ready", version: current.version } : current,
          ),
        ),
      ),
      fromEvent<Error>(nativeUpdater, "error").pipe(
        Stream.mapEffect((error) =>
          Effect.andThen(
            logFailure("Couldn't install the update", error),
            SubscriptionRef.update(status, (current): UpdateStatus =>
              isUpdating(current) ? { _tag: "InstallFailed", version: current.version } : current,
            ),
          ),
        ),
      ),
    ],
    { concurrency: "unbounded" },
  ).pipe(Stream.runDrain, Effect.forkScoped);

  yield* Stream.merge(Stream.tick(checkInterval), fromEvent(app, "browser-window-focus")).pipe(
    Stream.throttle({
      cost: () => 1,
      units: 1,
      duration: minCheckGap,
      strategy: "enforce",
    }),
    Stream.runForEach(() => check),
    Effect.forkScoped,
  );

  return {
    updates: Stream.map(SubscriptionRef.changes(status), withInstalledVersion),
    check: Effect.asVoid(Effect.forkIn(check, scope)),
    download: Effect.asVoid(Effect.forkIn(download, scope)),
    install,
  };
});

const disabledUpdater: UpdaterService = {
  updates: Stream.sync(() => withInstalledVersion({ _tag: "Disabled" })),
  check: Effect.void,
  download: Effect.void,
  install: Effect.void,
};

export class Updater extends Context.Service<Updater, UpdaterService>()(
  "@jaquelene/desktop/Updater",
) {
  static readonly layer = Layer.effect(Updater)(
    Effect.suspend(() => (app.isPackaged ? makeUpdater : Effect.succeed(disabledUpdater))),
  );
}
