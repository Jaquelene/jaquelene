import { Schema } from "effect";
import { Rpc, RpcGroup } from "effect/rpc";
import { compareText } from "#bridge/compare-text.ts";
import {
  Entry,
  EntrySummary,
  type FolderEntry,
  getEntryName,
  type ImageEntry,
  type ListedFile,
} from "#bridge/entries.ts";
import { FileKind } from "#bridge/file-kinds.ts";
import {
  type FilePlace,
  filePlaces,
  type FileUsage,
  type UsageByFile,
  usageOf,
} from "#bridge/files.ts";
import { type Folder, folderSubtree } from "#bridge/folders.ts";
import { search } from "#bridge/search.ts";

const dayMs = 24 * 60 * 60 * 1000;
const squareTolerance = 0.05;

export const nowhere = "nowhere";
export const formats = ["image/png", "image/jpeg", "image/webp", "image/gif"] as const;
export const shapes = ["landscape", "portrait", "square"] as const;
export const periodDays = { "1d": 1, "7d": 7, "30d": 30, "365d": 365 } as const;

export type Format = (typeof formats)[number];
export type Shape = (typeof shapes)[number];
export type Period = keyof typeof periodDays;

interface FileFacts {
  file: ListedFile;
  usage: FileUsage;
  today: number;
}

function isPlace(value: string): value is FilePlace {
  return filePlaces.some((place) => place === value);
}

function isPeriod(value: string): value is Period {
  return Object.hasOwn(periodDays, value);
}

function shapeOf({ width, height }: ImageEntry): Shape | undefined {
  if (width <= 0 || height <= 0) return undefined;
  const ratio = width / height;
  if (Math.abs(ratio - 1) <= squareTolerance) return "square";
  return ratio > 1 ? "landscape" : "portrait";
}

export const facetKeys = [
  "kind",
  "source",
  "usedIn",
  "campaign",
  "format",
  "shape",
  "added",
] as const;
export const FacetKey = Schema.Literals(facetKeys);
export type FacetKey = typeof FacetKey.Type;

const facetMatchers: Record<FacetKey, (value: string, facts: FileFacts) => boolean> = {
  kind: (value, { file }) => file.kind === value,
  source: (value, { file }) => file.source === value,
  usedIn: (value, { usage }) =>
    isPlace(value)
      ? usage[value].length > 0
      : value === nowhere && filePlaces.every((place) => usage[place].length === 0),
  campaign: (value, { usage }) => usage.campaignIds.includes(value),
  format: (value, { file }) => file.kind === "image" && file.mime === value,
  shape: (value, { file }) => file.kind === "image" && shapeOf(file) === value,
  added: (value, { file, today }) =>
    isPeriod(value) && file.createdAt >= today - (periodDays[value] - 1) * dayMs,
};

export const Join = Schema.Literals(["and", "or"]);
export type Join = typeof Join.Type;

export const Rule = Schema.Struct({
  facet: FacetKey,
  values: Schema.Array(Schema.String),
  negated: Schema.Boolean,
  join: Join,
});
export type Rule = typeof Rule.Type;

export const Filter = Schema.Array(Rule);
export type Filter = typeof Filter.Type;

export const SortDirection = Schema.Literals(["asc", "desc"]);
export type SortDirection = typeof SortDirection.Type;

type Sortable = Pick<Entry, "kind" | "name" | "createdAt"> &
  Partial<Pick<ImageEntry, "width" | "height">>;

function byName(a: Sortable, b: Sortable) {
  return compareText(getEntryName(a), getEntryName(b));
}

function areaOf({ width = 0, height = 0 }: Sortable) {
  return width * height;
}

export const sortFieldIds = ["added", "name", "dimensions"] as const;
export type SortFieldId = (typeof sortFieldIds)[number];

const sortComparers: Record<SortFieldId, (a: Sortable, b: Sortable) => number> = {
  added: (a, b) => a.createdAt - b.createdAt,
  name: byName,
  dimensions: (a, b) => areaOf(a) - areaOf(b),
};

export const Sorting = Schema.Struct({
  field: Schema.Literals(sortFieldIds),
  direction: SortDirection,
});
export type Sorting = typeof Sorting.Type;

export const FileQuery = Schema.Struct({
  folderId: Schema.NullOr(Schema.String),
  kind: Schema.NullOr(FileKind),
  text: Schema.String,
  filter: Filter,
  sorting: Sorting,
  today: Schema.Number,
});
export type FileQuery = typeof FileQuery.Type;

export const FilePage = Schema.Struct({
  entries: Schema.Array(Entry),
  total: Schema.Number,
  fileTotal: Schema.Number,
});
export type FilePage = typeof FilePage.Type;

export interface Library {
  readonly folders: readonly Folder[];
  readonly files: readonly ListedFile[];
}

function clausesOf(filter: Filter) {
  const clauses: Rule[][] = [];
  for (const rule of filter) {
    const clause = clauses.at(-1);
    if (clause && rule.join === "and") clause.push(rule);
    else clauses.push([rule]);
  }
  return clauses;
}

function matchesRule({ facet, values, negated }: Rule, facts: FileFacts) {
  const matches = facetMatchers[facet];
  return values.some((value) => matches(value, facts)) !== negated;
}

const usageFacets: ReadonlySet<FacetKey> = new Set(["usedIn", "campaign"]);

export function needsUsage({ filter }: FileQuery) {
  return filter.some((rule) => usageFacets.has(rule.facet));
}

function filterFiles(
  files: readonly ListedFile[],
  usage: UsageByFile,
  filter: Filter,
  today: number,
) {
  const clauses = clausesOf(filter);
  return files.filter((file) => {
    const facts = { file, usage: usageOf(usage, file.id), today };
    return clauses.some((clause) => clause.every((rule) => matchesRule(rule, facts)));
  });
}

function sortEntries<Item extends Sortable>(items: readonly Item[], { field, direction }: Sorting) {
  const sign = direction === "asc" ? 1 : -1;
  const compare = sortComparers[field];
  return items.toSorted((a, b) => sign * compare(a, b) || byName(a, b));
}

function searchFiles(files: readonly ListedFile[], text: string) {
  const labeled = files.map((file) => ({ label: getEntryName(file), file }));
  return search(labeled, text, Infinity).map(({ file }) => file);
}

function folderEntries(folders: readonly Folder[], folderId: string | null): FolderEntry[] {
  return folders.flatMap((folder) =>
    folder.parentId === folderId ? [{ kind: "folder" as const, ...folder }] : [],
  );
}

export function queryEntries(
  { folders, files }: Library,
  usage: UsageByFile,
  { folderId, kind, text, filter, sorting, today }: FileQuery,
): readonly Entry[] {
  const ofKind = kind === null ? files : files.filter((file) => file.kind === kind);
  const searched = text.trim();
  if (filter.length === 0 && searched === "") {
    const shown = ofKind.filter((file) => file.folderId === folderId);
    return [
      ...sortEntries(folderEntries(folders, folderId), sorting),
      ...sortEntries(shown, sorting),
    ];
  }
  const within = folderId === null ? null : folderSubtree(folders, [folderId]);
  const scoped =
    within === null
      ? ofKind
      : ofKind.filter((file) => file.folderId !== null && within.has(file.folderId));
  const filtered = filter.length === 0 ? scoped : filterFiles(scoped, usage, filter, today);
  const sorted = sortEntries(filtered, sorting);
  return searched === "" ? sorted : searchFiles(sorted, searched);
}

export class FileQueryRpcs extends RpcGroup.make(
  Rpc.make("WatchFilePage", {
    payload: { query: FileQuery, limit: Schema.Number, reveal: Schema.NullOr(Schema.String) },
    success: FilePage,
    stream: true,
  }),
  Rpc.make("ResolveEntries", {
    payload: { query: FileQuery, except: Schema.Array(Schema.String) },
    success: Schema.Array(EntrySummary),
  }),
) {}
