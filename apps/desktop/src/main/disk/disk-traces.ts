import path from "node:path";
import { Effect, Stream } from "effect";
import { app, shell } from "electron";
import type { DiskTracePlace, DiskTrace, DiskTraceKind } from "#bridge/disk.ts";
import { findFiles, listFiles, measure } from "#main/disk/files.ts";
import { logFailure } from "#main/log.ts";
import { isDatabaseFile } from "#main/storage/database.ts";
import { tryStorage } from "#main/storage/storage-error.ts";

const appFilePattern = /^\.?app\.jaquelene\.desktop(\.|$)/;
const installerFilePattern = /^app\.jaquelene\.desktop\.ShipIt(\.|$)/;
const profileCachePattern = /Cache$/;
const updaterCacheName = "@jaquelenedesktop-updater";
const crashReportPattern = /^Jaquelene( Helper.*)?[-_]/;
const measureInterval = "10 seconds";

interface Target {
  place: DiskTracePlace;
  file: string;
  location?: string;
}

interface Source {
  place: DiskTracePlace;
  directories: string[];
  pattern?: RegExp;
}

function getKind(place: DiskTracePlace, file: string): DiskTraceKind {
  if (place === "updateFiles") return "updates";
  if (place === "caches") return "caches";
  if (place !== "appData") return "other";

  const name = path.basename(file);
  if (isDatabaseFile(name)) return "database";
  return profileCachePattern.test(name) ? "caches" : "other";
}

async function findAppData(): Promise<Target[]> {
  const userData = app.getPath("userData");
  const logs = app.getPath("logs");
  const files = new Set([...(await listFiles(userData)), logs]);
  return Array.from(files, (file) =>
    file === logs ? { place: "logs", file } : { place: "appData", file, location: userData },
  );
}

async function searchSource({
  place,
  directories,
  pattern = appFilePattern,
}: Source): Promise<Target[]> {
  const files = await findFiles(directories, pattern);
  return files.map((file) => ({
    place: installerFilePattern.test(path.basename(file)) ? "updateFiles" : place,
    file,
  }));
}

async function findSystemTraces(): Promise<Target[]> {
  const library = path.join(app.getPath("home"), "Library");
  const caches = path.join(library, "Caches");
  const preferences = path.join(library, "Preferences");
  const crashReports = path.join(library, "Logs/DiagnosticReports");
  const temp = app.getPath("temp");
  const systemCaches = path.join(temp, "../C");

  const sources: Source[] = [
    { place: "caches", directories: [caches, systemCaches] },
    { place: "networkData", directories: [path.join(library, "HTTPStorages")] },
    { place: "preferences", directories: [preferences, path.join(preferences, "ByHost")] },
    { place: "windowState", directories: [path.join(library, "Saved Application State")] },
    { place: "temporaryFiles", directories: [temp] },
    {
      place: "crashReports",
      directories: [
        crashReports,
        path.join(crashReports, "Retired"),
        path.join(library, "Application Support/CrashReporter"),
      ],
      pattern: crashReportPattern,
    },
  ];
  const targets = await Promise.all(sources.map(searchSource));

  return [{ place: "updateFiles", file: path.join(caches, updaterCacheName) }, ...targets.flat()];
}

async function findTargets() {
  const isInstalled = app.isPackaged && process.platform === "darwin";
  const [appData, systemTraces] = await Promise.all([
    findAppData(),
    isInstalled ? findSystemTraces() : [],
  ]);
  return [...appData, ...systemTraces];
}

function abbreviateHome(file: string, home: string) {
  return file.startsWith(home + path.sep) ? `~${file.slice(home.length)}` : file;
}

async function findTraces(signal: AbortSignal): Promise<DiskTrace[]> {
  const targets = await findTargets();
  signal.throwIfAborted();
  const home = app.getPath("home");
  const traces = await Promise.all(
    targets.map(async ({ place, file, location = file }) => ({
      kind: getKind(place, file),
      place,
      path: location,
      displayPath: abbreviateHome(location, home),
      bytes: await measure(file, signal),
    })),
  );
  return traces.filter(({ bytes }) => bytes > 0);
}

export const diskTraces = Stream.tick(measureInterval).pipe(
  Stream.mapEffect(() =>
    Effect.tryPromise(findTraces).pipe(
      Effect.catch(({ cause }) =>
        Effect.as(logFailure("Couldn't measure disk usage", cause), null),
      ),
    ),
  ),
);

export function showDiskTrace(tracePath: string) {
  return tryStorage(findTargets).pipe(
    Effect.map((targets) => {
      const isTrace = targets.some(({ file, location = file }) => location === tracePath);
      if (isTrace) shell.showItemInFolder(tracePath);
    }),
    Effect.catch(({ cause }) => logFailure("Couldn't show a disk location", cause)),
  );
}
