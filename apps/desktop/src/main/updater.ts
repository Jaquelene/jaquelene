import { Context, Effect, Layer, Queue, Stream, SubscriptionRef } from "effect";
import { app, autoUpdater as nativeUpdater } from "electron";
import electronUpdater, { type ProgressInfo } from "electron-updater";
import { UpdateStatus, type UpdaterState } from "#bridge/updater.ts";
import { listen } from "#main/listen.ts";

const checkInterval = "15 minutes";
const minCheckGap = "5 minutes";

const isChecking = UpdateStatus.isAnyOf(["Checking"]);
const isDownloading = UpdateStatus.isAnyOf(["Downloading"]);
const isPreparing = UpdateStatus.isAnyOf(["Preparing"]);
const isUpdating = UpdateStatus.isAnyOf(["Downloading", "Preparing", "Ready"]);
const isDownloadable = UpdateStatus.isAnyOf(["Available", "DownloadFailed", "InstallFailed"]);

interface UpdaterService {
  readonly state: Stream.Stream<UpdaterState>;
  readonly check: Effect.Effect<void>;
  readonly download: Effect.Effect<void>;
  readonly install: Effect.Effect<void>;
}

function logFailure(message: string, error: unknown) {
  return Effect.logError(`${message}: ${String(error).split("\n", 1)[0]}`);
}

function toState(status: UpdateStatus): UpdaterState {
  return { installedVersion: app.getVersion(), status };
}

const makeUpdater = Effect.gen(function* () {
  const { autoUpdater } = electronUpdater;
  autoUpdater.autoDownload = false;
  autoUpdater.logger = null;

  const scope = yield* Effect.scope;
  const runFork = Effect.runForkWith(yield* Effect.context());
  const status = yield* SubscriptionRef.make<UpdateStatus>({ _tag: "UpToDate" });
  let latestVersion: string | undefined;

  const transition = <From extends UpdateStatus>(
    isFrom: (current: UpdateStatus) => current is From,
    to: (current: From) => UpdateStatus,
  ) => SubscriptionRef.update(status, (current) => (isFrom(current) ? to(current) : current));

  const failUpdate = Effect.fnUntraced(function* (error: unknown) {
    const current = yield* SubscriptionRef.get(status);
    if (!isUpdating(current)) return;
    const { version } = current;
    if (isDownloading(current)) {
      yield* SubscriptionRef.set(status, { _tag: "DownloadFailed", version });
      yield* logFailure(`Couldn't download ${version}`, error);
    } else {
      yield* SubscriptionRef.set(status, { _tag: "InstallFailed", version });
      yield* logFailure(`Couldn't install ${version}`, error);
    }
  });

  const check = Effect.gen(function* () {
    const previous = yield* SubscriptionRef.get(status);
    if (isChecking(previous) || isUpdating(previous)) return;
    if (!isDownloadable(previous)) yield* SubscriptionRef.set(status, { _tag: "Checking" });

    const result = yield* Effect.tryPromise(() => autoUpdater.checkForUpdates());
    const version = result?.isUpdateAvailable ? result.updateInfo.version : undefined;
    latestVersion = version ?? latestVersion;
    yield* SubscriptionRef.update(status, (current): UpdateStatus => {
      if (isUpdating(current)) return current;
      if (!version) return { _tag: "UpToDate" };
      if (isDownloadable(current) && current.version === version) return current;
      return { _tag: "Available", version };
    });
  }).pipe(
    Effect.catch(({ cause }) =>
      Effect.andThen(
        transition(isChecking, () => ({ _tag: "CheckFailed" })),
        logFailure("Couldn't check for updates", cause),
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
    yield* Effect.tryPromise(() => autoUpdater.downloadUpdate());
  }).pipe(Effect.catch(({ cause }) => failUpdate(cause)));

  const install = Effect.gen(function* () {
    const { _tag } = yield* SubscriptionRef.get(status);
    if (_tag === "Ready") autoUpdater.quitAndInstall();
  });

  yield* listen(autoUpdater, "download-progress", ({ percent }: ProgressInfo) => {
    runFork(transition(isDownloading, (current) => ({ ...current, progress: percent / 100 })));
  });
  yield* listen(autoUpdater, "update-downloaded", () => {
    runFork(transition(isDownloading, ({ version }) => ({ _tag: "Preparing", version })));
  });
  yield* listen(nativeUpdater, "update-downloaded", () => {
    runFork(transition(isPreparing, ({ version }) => ({ _tag: "Ready", version })));
  });
  yield* listen(nativeUpdater, "error", (error: Error) => {
    runFork(failUpdate(error));
  });

  const focus = Stream.callback<void>((queue) =>
    listen(app, "browser-window-focus", () => Queue.offerUnsafe(queue, undefined)),
  );
  yield* Stream.merge(Stream.tick(checkInterval), focus).pipe(
    Stream.throttle({ cost: () => 1, units: 1, duration: minCheckGap, strategy: "enforce" }),
    Stream.runForEach(() => check),
    Effect.forkScoped,
  );

  return {
    state: Stream.map(SubscriptionRef.changes(status), toState),
    check: Effect.asVoid(Effect.forkIn(check, scope)),
    download: Effect.asVoid(Effect.forkIn(download, scope)),
    install,
  };
});

const disabledUpdater: UpdaterService = {
  state: Stream.sync(() => toState({ _tag: "Disabled" })),
  check: Effect.void,
  download: Effect.void,
  install: Effect.void,
};

export class Updater extends Context.Service<Updater, UpdaterService>()(
  "@jaquelene/desktop/Updater",
) {
  static readonly layer = Layer.effect(Updater)(
    app.isPackaged ? makeUpdater : Effect.succeed(disabledUpdater),
  );
}
