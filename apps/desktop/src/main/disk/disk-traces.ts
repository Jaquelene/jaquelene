import path from "node:path";
import { Effect, Stream } from "effect";
import { app, shell } from "electron";
import type { DiskTracePlace, DiskTrace, DiskTraceKind } from "#bridge/disk.ts";
import { findFiles, listFiles, measure } from "#main/disk/files.ts";
import { logFailure } from "#main/log.ts";
import { isDatabaseFile } from "#main/storage/database.ts";
import { tryStorage } from "#main/storage/storage-error.ts";

const appFileName = /^\.?app\.jaquelene\.desktop(\.|$)/;
const installerFileName = /^app\.jaquelene\.desktop\.ShipIt(\.|$)/;
const profileCacheName = /Cache$/;
const updaterCacheName = "@jaquelenedesktop-updater";
const crashReportName = /^Jaquelene( Helper.*)?[-_]/;
const measureInterval = "10 seconds";

interface Target {
  kind: DiskTraceKind;
  place: DiskTracePlace;
  file: string;
  location?: string;
}

interface Source {
  place: DiskTracePlace;
  directories: string[];
  name?: RegExp;
}

function classifyProfileFile(name: string): DiskTraceKind {
  if (isDatabaseFile(name)) return "chats";
  return profileCacheName.test(name) ? "caches" : "other";
}

async function findAppData(): Promise<Target[]> {
  const userData = app.getPath("userData");
  const logs = app.getPath("logs");
  const files = new Set([...(await listFiles(userData)), logs]);
  return Array.from(files, (file) =>
    file === logs
      ? { kind: "other", place: "logs", file }
      : {
          kind: classifyProfileFile(path.basename(file)),
          place: "appData",
          file,
          location: userData,
        },
  );
}

async function searchSource({ place, directories, name = appFileName }: Source): Promise<Target[]> {
  const files = await findFiles(directories, name);
  return files.map((file) =>
    installerFileName.test(path.basename(file))
      ? { kind: "updates", place: "updateFiles", file }
      : { kind: place === "caches" ? "caches" : "other", place, file },
  );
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
      name: crashReportName,
    },
  ];
  const targets = await Promise.all(sources.map(searchSource));

  return [
    { kind: "updates", place: "updateFiles", file: path.join(caches, updaterCacheName) },
    ...targets.flat(),
  ];
}

async function findTargets() {
  const isInstalled = app.isPackaged && process.platform === "darwin";
  return [...(await findAppData()), ...(isInstalled ? await findSystemTraces() : [])];
}

function abbreviateHome(file: string) {
  const home = app.getPath("home");
  return file.startsWith(home + path.sep) ? `~${file.slice(home.length)}` : file;
}

async function findTraces(): Promise<DiskTrace[]> {
  const targets = await findTargets();
  const traces = await Promise.all(
    targets.map(async ({ kind, place, file, location = file }) => ({
      kind,
      place,
      path: location,
      displayPath: abbreviateHome(location),
      bytes: await measure(file),
    })),
  );
  return traces.filter(({ bytes }) => bytes > 0);
}

export const diskTraces = Stream.tick(measureInterval).pipe(
  Stream.mapEffect(() =>
    tryStorage(findTraces).pipe(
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
