import { promises as fs } from "original-fs";
import path from "node:path";
import { Effect, Stream } from "effect";
import { app } from "electron";
import type { DiskTrace } from "#bridge/disk.ts";
import { logFailure } from "#main/log.ts";
import { nullIfMissing } from "#main/storage/data-file.ts";
import { databaseName } from "#main/storage/database.ts";
import { tryStorage } from "#main/storage/storage-error.ts";

const appId = "app.jaquelene.desktop";
const updaterCacheName = "@jaquelenedesktop-updater";
const crashReportName = /^Jaquelene( Helper.*)?[-_]/;
const blockBytes = 512;
const measureInterval = "10 seconds";

interface Target {
  kind: DiskTrace["kind"];
  file: string;
  location?: string;
}

async function listDirectory(directory: string) {
  return (await nullIfMissing(fs.readdir(directory))) ?? [];
}

async function measure(file: string): Promise<number> {
  const stats = await nullIfMissing(fs.lstat(file));
  if (!stats) return 0;
  const names = stats.isDirectory() ? await listDirectory(file) : [];
  const sizes = await Promise.all(names.map((name) => measure(path.join(file, name))));
  return sizes.reduce((total, size) => total + size, stats.blocks * blockBytes);
}

async function findMatches(directory: string, matches: (name: string) => boolean) {
  const names = await listDirectory(directory);
  return names.filter(matches).map((name) => path.join(directory, name));
}

async function findUserData(logs: string): Promise<Target[]> {
  const location = app.getPath("userData");
  const files = await findMatches(location, () => true);
  const database = path.join(location, databaseName);
  return files
    .filter((file) => file !== logs)
    .map((file) => ({
      kind: file === database || file.startsWith(`${database}-`) ? "chats" : "other",
      file,
      location,
    }));
}

async function findInstalledTraces(): Promise<Target[]> {
  const library = path.join(app.getPath("home"), "Library");
  const temp = app.getPath("temp");
  const crashReports = path.join(library, "Logs/DiagnosticReports");

  const [owned, reports] = await Promise.all([
    Promise.all(
      [
        path.join(library, "Caches"),
        path.join(library, "HTTPStorages"),
        path.join(library, "Preferences"),
        path.join(library, "Preferences/ByHost"),
        path.join(library, "Saved Application State"),
        path.join(temp, "../C"),
        path.resolve(temp),
      ].map((directory) =>
        findMatches(directory, (name) => name === appId || name.startsWith(`${appId}.`)),
      ),
    ),
    Promise.all(
      [
        crashReports,
        path.join(crashReports, "Retired"),
        path.join(library, "Application Support/CrashReporter"),
      ].map((directory) => findMatches(directory, (name) => crashReportName.test(name))),
    ),
  ]);

  return [
    { kind: "app", file: path.resolve(app.getPath("exe"), "../../..") },
    { kind: "updates", file: path.join(library, "Caches", updaterCacheName) },
    ...owned.flat().map((file): Target => ({
      kind: path.basename(file).startsWith(`${appId}.ShipIt`) ? "updates" : "other",
      file,
    })),
    ...reports.flat().map((file): Target => ({ kind: "other", file })),
  ];
}

function describeLocation(location: string) {
  const home = app.getPath("home");
  return location.startsWith(home + path.sep) ? `~${location.slice(home.length)}` : location;
}

async function findTraces(): Promise<DiskTrace[]> {
  const logs = app.getPath("logs");
  const isInstalled = app.isPackaged && process.platform === "darwin";
  const targets: Target[] = [
    { kind: "other", file: logs },
    ...(await findUserData(logs)),
    ...(isInstalled ? await findInstalledTraces() : []),
  ];
  const traces = await Promise.all(
    targets.map(async ({ kind, file, location = file }) => ({
      kind,
      location: describeLocation(location),
      bytes: await measure(file),
    })),
  );
  return traces.filter(({ bytes }) => bytes > 0);
}

export const watchDiskTraces = Stream.tick(measureInterval).pipe(
  Stream.mapEffect(() =>
    tryStorage(findTraces).pipe(
      Effect.catch(({ cause }) =>
        Effect.as(logFailure("Couldn't measure disk usage", cause), null),
      ),
    ),
  ),
);
