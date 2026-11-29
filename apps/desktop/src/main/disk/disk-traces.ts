import path from "node:path";
import { Effect, Stream } from "effect";
import { app } from "electron";
import type { DiskPlace, DiskTrace, DiskTraceKind } from "#bridge/disk.ts";
import { findFiles, listFiles, measure } from "#main/disk/files.ts";
import { logFailure } from "#main/log.ts";
import { isDatabaseFile } from "#main/storage/database.ts";
import { tryStorage } from "#main/storage/storage-error.ts";

const appFileName = /^\.?app\.jaquelene\.desktop(\.|$)/;
const installerFileName = /^app\.jaquelene\.desktop\.ShipIt(\.|$)/;
const updaterCacheName = "@jaquelenedesktop-updater";
const crashReportName = /^Jaquelene( Helper.*)?[-_]/;
const measureInterval = "10 seconds";

interface Target {
  kind: DiskTraceKind;
  place: DiskPlace;
  file: string;
  location?: string;
}

interface Source {
  place: DiskPlace;
  directory: string;
  name: RegExp;
}

async function findAppData(): Promise<Target[]> {
  const userData = app.getPath("userData");
  const logs = app.getPath("logs");
  const files = new Set([...(await listFiles(userData)), logs]);
  return Array.from(files, (file) =>
    file === logs
      ? { kind: "other", place: "logs", file }
      : {
          kind: isDatabaseFile(path.basename(file)) ? "chats" : "other",
          place: "appData",
          file,
          location: userData,
        },
  );
}

async function searchSource({ place, directory, name }: Source): Promise<Target[]> {
  const files = await findFiles(directory, name);
  return files.map((file) =>
    installerFileName.test(path.basename(file))
      ? { kind: "updates", place: "updateFiles", file }
      : { kind: "other", place, file },
  );
}

async function findSystemTraces(): Promise<Target[]> {
  const library = path.join(app.getPath("home"), "Library");
  const caches = path.join(library, "Caches");
  const preferences = path.join(library, "Preferences");
  const crashReports = path.join(library, "Logs/DiagnosticReports");
  const crashReporter = path.join(library, "Application Support/CrashReporter");
  const temp = app.getPath("temp");

  const sources: Source[] = [
    { place: "caches", directory: caches, name: appFileName },
    { place: "caches", directory: path.join(temp, "../C"), name: appFileName },
    { place: "networkData", directory: path.join(library, "HTTPStorages"), name: appFileName },
    { place: "preferences", directory: preferences, name: appFileName },
    { place: "preferences", directory: path.join(preferences, "ByHost"), name: appFileName },
    {
      place: "windowState",
      directory: path.join(library, "Saved Application State"),
      name: appFileName,
    },
    { place: "temporaryFiles", directory: temp, name: appFileName },
    { place: "crashReports", directory: crashReports, name: crashReportName },
    {
      place: "crashReports",
      directory: path.join(crashReports, "Retired"),
      name: crashReportName,
    },
    { place: "crashReports", directory: crashReporter, name: crashReportName },
  ];
  const targets = await Promise.all(sources.map(searchSource));

  return [
    { kind: "updates", place: "updateFiles", file: path.join(caches, updaterCacheName) },
    ...targets.flat(),
  ];
}

function abbreviateHome(file: string) {
  const home = app.getPath("home");
  return file.startsWith(home + path.sep) ? `~${file.slice(home.length)}` : file;
}

async function findTraces(): Promise<DiskTrace[]> {
  const isInstalled = app.isPackaged && process.platform === "darwin";
  const targets = [...(await findAppData()), ...(isInstalled ? await findSystemTraces() : [])];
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
