import { Schema } from "effect";
import { Rpc, RpcGroup } from "effect/rpc";
import {
  Asset,
  type AssetPlace,
  type AssetUsage,
  getImageName,
  NamedAsset,
  searchImages,
  type UsageByAsset,
  usageOf,
} from "#bridge/assets.ts";
import { compareText } from "#bridge/compare-text.ts";

const dayMs = 24 * 60 * 60 * 1000;
const squareTolerance = 0.05;

export const places = ["artwork", "documents", "chats"] as const satisfies readonly AssetPlace[];
export const nowhere = "nowhere";
export const formats = ["image/png", "image/jpeg", "image/webp", "image/gif"] as const;
export const shapes = ["landscape", "portrait", "square"] as const;
export const periodDays = { "1d": 1, "7d": 7, "30d": 30, "365d": 365 } as const;

export type Format = (typeof formats)[number];
export type Shape = (typeof shapes)[number];
export type Period = keyof typeof periodDays;

interface FileFacts {
  file: Asset;
  usage: AssetUsage;
  today: number;
}

function isPlace(value: string): value is AssetPlace {
  return places.some((place) => place === value);
}

function isPeriod(value: string): value is Period {
  return Object.hasOwn(periodDays, value);
}

function shapeOf({ width, height }: Asset): Shape | undefined {
  if (width <= 0 || height <= 0) return undefined;
  const ratio = width / height;
  if (Math.abs(ratio - 1) <= squareTolerance) return "square";
  return ratio > 1 ? "landscape" : "portrait";
}

export const facetKeys = ["source", "usedIn", "campaign", "format", "shape", "added"] as const;
export const FacetKey = Schema.Literals(facetKeys);
export type FacetKey = typeof FacetKey.Type;

const facetMatchers: Record<FacetKey, (value: string, facts: FileFacts) => boolean> = {
  source: (value, { file }) => file.source === value,
  usedIn: (value, { usage }) =>
    isPlace(value)
      ? usage[value].length > 0
      : value === nowhere && places.every((place) => usage[place].length === 0),
  campaign: (value, { usage }) => usage.campaignIds.includes(value),
  format: (value, { file }) => file.mime === value,
  shape: (value, { file }) => shapeOf(file) === value,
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

function byName(a: Asset, b: Asset) {
  return compareText(getImageName(a), getImageName(b));
}

export const sortFieldIds = ["added", "name", "dimensions"] as const;
export type SortFieldId = (typeof sortFieldIds)[number];

const sortComparers: Record<SortFieldId, (a: Asset, b: Asset) => number> = {
  added: (a, b) => a.createdAt - b.createdAt,
  name: byName,
  dimensions: (a, b) => a.width * a.height - b.width * b.height,
};

export const Sorting = Schema.Struct({
  field: Schema.Literals(sortFieldIds),
  direction: SortDirection,
});
export type Sorting = typeof Sorting.Type;

export const FileQuery = Schema.Struct({
  filter: Filter,
  sorting: Sorting,
  search: Schema.String,
  today: Schema.Number,
});
export type FileQuery = typeof FileQuery.Type;

export const FilePage = Schema.Struct({ files: Schema.Array(Asset), total: Schema.Number });
export type FilePage = typeof FilePage.Type;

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

function filterFiles(files: readonly Asset[], usage: UsageByAsset, filter: Filter, today: number) {
  if (filter.length === 0) return files;
  const clauses = clausesOf(filter);
  return files.filter((file) => {
    const facts = { file, usage: usageOf(usage, file.id), today };
    return clauses.some((clause) => clause.every((rule) => matchesRule(rule, facts)));
  });
}

function sortFiles(files: readonly Asset[], { field, direction }: Sorting) {
  const sign = direction === "asc" ? 1 : -1;
  const compare = sortComparers[field];
  return files.toSorted((a, b) => sign * compare(a, b) || byName(a, b));
}

export function queryFiles(files: readonly Asset[], usage: UsageByAsset, query: FileQuery) {
  const filtered = filterFiles(files, usage, query.filter, query.today);
  return sortFiles(searchImages(filtered, query.search), query.sorting);
}

export class FileQueryRpcs extends RpcGroup.make(
  Rpc.make("WatchFilePage", {
    payload: { query: FileQuery, limit: Schema.Number, reveal: Schema.NullOr(Schema.String) },
    success: FilePage,
    stream: true,
  }),
  Rpc.make("ResolveFiles", {
    payload: { query: FileQuery, except: Schema.Array(Schema.String) },
    success: Schema.Array(NamedAsset),
  }),
) {}
