import path from "node:path";
import { Effect, Stream } from "effect";
import { app, shell } from "electron";
import type { ChatKind } from "#bridge/chats.ts";
import type { DiskTrace, DiskTraceKind, DiskTracePlace } from "#bridge/disk.ts";
import { type ChatContentSize, measureChatContent } from "#main/chats/chat-store.ts";
import { findFiles, listFiles, measure } from "#main/disk/files.ts";
import { blobDirectory } from "#main/files/blob-store.ts";
import { logFailure } from "#main/log.ts";
import { byPlatform } from "#main/platform.ts";
import {
  countChanges,
  isDatabaseFile,
  measureTables,
  type TableSize,
} from "#main/storage/database.ts";
import { tryStorage } from "#main/storage/storage-error.ts";

const appFilePattern = /^\.?app\.jaquelene\.desktop(\.|$)/;
const installerFilePattern = /^app\.jaquelene\.desktop\.ShipIt(\.|$)/;
const profileCachePattern = /Cache$/;
const updaterCacheName = "@jaquelenedesktop-updater";
const crashReportPattern = /^Jaquelene( Helper.*)?[-_]/;
const measureInterval = "10 seconds";

const tableKinds: Record<string, DiskTraceKind | "chats"> = {
  assistant_attachments: "assistant",
  chats: "chats",
  messages: "chats",
  events: "chats",
  usage: "chats",
  compactions: "chats",
  message_search: "chats",
  message_search_config: "chats",
  message_search_data: "chats",
  message_search_docsize: "chats",
  message_search_idx: "chats",
  message_knowledge: "chats",
  harness_sessions: "chats",
  drafts: "campaigns",
  campaigns: "campaigns",
  campaign_settings: "campaigns",
  scenarios: "campaigns",
  files: "documents",
  folders: "documents",
  document_contents: "documents",
  image_contents: "images",
  file_provenance: "images",
  settings: "other",
  search_entries: "other",
  search_index: "other",
  search_index_config: "other",
  search_index_content: "other",
  search_index_data: "other",
  search_index_docsize: "other",
  search_index_idx: "other",
  effect_sql_migrations: "other",
};

const chatKinds: Record<ChatKind, DiskTraceKind> = {
  campaign: "campaigns",
  assistant: "assistant",
};

interface DatabaseSizes {
  tables: readonly TableSize[];
  chatContent: readonly ChatContentSize[];
}

interface Target {
  place: DiskTracePlace;
  file: string;
  location?: string;
}

type TraceLocation = Omit<DiskTrace, "kind" | "bytes">;

interface Source {
  place: DiskTracePlace;
  directories: string[];
  pattern?: RegExp;
}

function getKind(place: DiskTracePlace, file: string): DiskTraceKind {
  if (place === "caches") return "caches";
  if (place !== "appData") return "other";
  if (path.basename(file) === blobDirectory) return "images";

  return profileCachePattern.test(path.basename(file)) ? "caches" : "other";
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

function getUserCachesPath() {
  const home = app.getPath("home");
  return byPlatform({
    mac: path.join(home, "Library/Caches"),
    windows: process.env.LOCALAPPDATA || path.join(home, "AppData/Local"),
    linux: process.env.XDG_CACHE_HOME || path.join(home, ".cache"),
  });
}

async function findMacTraces(caches: string): Promise<Target[]> {
  const library = path.join(app.getPath("home"), "Library");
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
  return targets.flat();
}

const findPlatformTraces = byPlatform<((caches: string) => Promise<Target[]>) | undefined>({
  mac: findMacTraces,
  windows: undefined,
  linux: undefined,
});

async function findSystemTraces(): Promise<Target[]> {
  const caches = getUserCachesPath();
  const platformTraces = (await findPlatformTraces?.(caches)) ?? [];
  return [{ place: "updateFiles", file: path.join(caches, updaterCacheName) }, ...platformTraces];
}

async function findTargets() {
  const [appData, systemTraces] = await Promise.all([
    findAppData(),
    app.isPackaged ? findSystemTraces() : [],
  ]);
  return [...appData, ...systemTraces];
}

function abbreviateHome(file: string, home: string) {
  return file.startsWith(home + path.sep) ? `~${file.slice(home.length)}` : file;
}

interface FileTraces {
  traces: DiskTrace[];
  database?: { location: TraceLocation; bytes: number };
}

function splitChats(bytes: number, chatContent: readonly ChatContentSize[]) {
  const contentBytes = chatContent.reduce((total, content) => total + content.bytes, 0);
  if (contentBytes === 0) return [{ kind: chatKinds.campaign, bytes }];
  return chatContent.map((content) => ({
    kind: chatKinds[content.kind],
    bytes: Math.round((bytes * content.bytes) / contentBytes),
  }));
}

function splitDatabase(
  { traces, database }: FileTraces,
  { tables, chatContent }: DatabaseSizes,
): DiskTrace[] {
  if (!database) return traces;
  const { location, bytes } = database;
  const tableTraces = tables.flatMap(({ name, bytes }) => {
    const kind = tableKinds[name];
    if (kind === "chats") {
      return splitChats(bytes, chatContent).map((split) => ({ ...location, ...split }));
    }
    return kind ? [{ kind, ...location, bytes }] : [];
  });
  const tableBytes = tableTraces.reduce((total, trace) => total + trace.bytes, 0);
  const remainder = Math.max(0, bytes - tableBytes);
  return [...traces, ...tableTraces, { kind: "other", ...location, bytes: remainder }];
}

async function findTraces(signal: AbortSignal): Promise<FileTraces> {
  const targets = await findTargets();
  signal.throwIfAborted();
  const home = app.getPath("home");
  const measured = await Promise.all(
    targets.map(async ({ place, file, location = file }) => ({
      isDatabase: place === "appData" && isDatabaseFile(path.basename(file)),
      kind: getKind(place, file),
      place,
      path: location,
      displayPath: abbreviateHome(location, home),
      bytes: await measure(file, signal),
    })),
  );

  const files: FileTraces = { traces: [] };
  for (const { isDatabase, kind, bytes, ...location } of measured) {
    if (isDatabase) files.database = { location, bytes: bytes + (files.database?.bytes ?? 0) };
    else files.traces.push({ kind, ...location, bytes });
  }
  return files;
}

const fileTraces = Stream.tick(measureInterval).pipe(
  Stream.mapEffect(() =>
    Effect.tryPromise(findTraces).pipe(
      Effect.catch(({ cause }) =>
        Effect.as(logFailure("Couldn't measure disk usage", cause), null),
      ),
    ),
  ),
);

function warnUnsortedTables(tables: readonly TableSize[]) {
  return Effect.forEach(
    tables.filter(({ name }) => !(name in tableKinds) && !name.startsWith("sqlite_")),
    ({ name }) => Effect.logWarning(`Disk usage doesn't sort the ${name} table into a row`),
  );
}

const tableSizes = Stream.tick(measureInterval).pipe(
  Stream.mapEffect(() =>
    countChanges.pipe(
      Effect.catch(({ cause }) =>
        Effect.as(logFailure("Couldn't check database changes", cause), null),
      ),
    ),
  ),
  Stream.changes,
  Stream.mapEffect(() =>
    Effect.all({
      tables: Effect.tap(measureTables, warnUnsortedTables),
      chatContent: measureChatContent,
    }).pipe(
      Effect.catch(({ cause }) =>
        Effect.as(logFailure("Couldn't measure database tables", cause), {
          tables: [],
          chatContent: [],
        }),
      ),
    ),
  ),
);

export const diskTraces = Stream.zipLatestWith(
  fileTraces,
  tableSizes,
  (files, sizes) => files && splitDatabase(files, sizes).filter(({ bytes }) => bytes > 0),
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
