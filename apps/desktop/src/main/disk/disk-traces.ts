import { promises as fs } from "original-fs";
import path from "node:path";
import { Effect, Stream } from "effect";
import { app } from "electron";
import type { DiskTrace, DiskTraceKind } from "#bridge/disk.ts";
import { logFailure } from "#main/log.ts";
import { nullIfMissing } from "#main/storage/data-file.ts";
import { isDatabaseFile } from "#main/storage/database.ts";
import { tryStorage } from "#main/storage/storage-error.ts";

const appId = "app.jaquelene.desktop";
const installerId = `${appId}.ShipIt`;
const updaterCacheName = "@jaquelenedesktop-updater";
const crashReportName = /^Jaquelene( Helper.*)?[-_]/;
const statBlockBytes = 512;
const measureInterval = "10 seconds";

interface Target {
  kind: DiskTraceKind;
  file: string;
  location?: string;
}

async function listFiles(directory: string) {
  const names = (await nullIfMissing(fs.readdir(directory))) ?? [];
  return names.map((name) => path.join(directory, name));
}

async function findFiles(directories: string[], matches: (name: string) => boolean) {
  const files = await Promise.all(directories.map(listFiles));
  return files.flat().filter((file) => matches(path.basename(file)));
}

async function measure(file: string): Promise<number> {
  const stats = await nullIfMissing(fs.lstat(file));
  if (!stats) return 0;
  const children = stats.isDirectory() ? await listFiles(file) : [];
  const sizes = await Promise.all(children.map(measure));
  return sizes.reduce((total, size) => total + size, stats.blocks * statBlockBytes);
}

async function findAppData(): Promise<Target[]> {
  const userData = app.getPath("userData");
  const logs = app.getPath("logs");
  const files = new Set([...(await listFiles(userData)), logs]);
  return Array.from(files, (file) => ({
    kind: isDatabaseFile(path.basename(file)) ? "chats" : "other",
    file,
    location: file === logs ? logs : userData,
  }));
}

async function findInstalledTraces(): Promise<Target[]> {
  const library = path.join(app.getPath("home"), "Library");
  const caches = path.join(library, "Caches");
  const crashReports = path.join(library, "Logs/DiagnosticReports");
  const temp = app.getPath("temp");

  const systemFiles = await findFiles(
    [
      caches,
      path.join(library, "HTTPStorages"),
      path.join(library, "Preferences"),
      path.join(library, "Preferences/ByHost"),
      path.join(library, "Saved Application State"),
      path.join(temp, "../C"),
      temp,
    ],
    (name) => name === appId || name.startsWith(`${appId}.`),
  );
  const crashReportFiles = await findFiles(
    [
      crashReports,
      path.join(crashReports, "Retired"),
      path.join(library, "Application Support/CrashReporter"),
    ],
    (name) => crashReportName.test(name),
  );

  return [
    { kind: "app", file: path.resolve(app.getPath("exe"), "../../..") },
    { kind: "updates", file: path.join(caches, updaterCacheName) },
    ...[...systemFiles, ...crashReportFiles].map((file): Target => ({
      kind: path.basename(file).startsWith(installerId) ? "updates" : "other",
      file,
    })),
  ];
}

function describeLocation(location: string) {
  const home = app.getPath("home");
  return location.startsWith(home + path.sep) ? `~${location.slice(home.length)}` : location;
}

async function findTraces(): Promise<DiskTrace[]> {
  const isInstalled = app.isPackaged && process.platform === "darwin";
  const targets = [...(await findAppData()), ...(isInstalled ? await findInstalledTraces() : [])];
  const traces = await Promise.all(
    targets.map(async ({ kind, file, location = file }) => ({
      kind,
      location: describeLocation(location),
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
