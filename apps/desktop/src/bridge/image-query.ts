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

export const places = ["covers", "documents", "chats"] as const satisfies readonly AssetPlace[];
export const nowhere = "nowhere";
export const formats = ["image/png", "image/jpeg", "image/webp", "image/gif"] as const;
export const shapes = ["landscape", "portrait", "square"] as const;
export const periodDays = { "1d": 1, "7d": 7, "30d": 30, "365d": 365 } as const;

export type Format = (typeof formats)[number];
export type Shape = (typeof shapes)[number];
export type Period = keyof typeof periodDays;

interface ImageFacts {
  image: Asset;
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

export const facetKeys = ["usedIn", "campaign", "format", "shape", "added"] as const;
export const FacetKey = Schema.Literals(facetKeys);
export type FacetKey = typeof FacetKey.Type;

const facetMatchers: Record<FacetKey, (value: string, facts: ImageFacts) => boolean> = {
  usedIn: (value, { usage }) =>
    isPlace(value)
      ? usage[value].length > 0
      : value === nowhere && places.every((place) => usage[place].length === 0),
  campaign: (value, { usage }) => usage.campaignIds.includes(value),
  format: (value, { image }) => image.mime === value,
  shape: (value, { image }) => shapeOf(image) === value,
  added: (value, { image, today }) =>
    isPeriod(value) && image.createdAt >= today - (periodDays[value] - 1) * dayMs,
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

export const ImageQuery = Schema.Struct({
  filter: Filter,
  sorting: Sorting,
  search: Schema.String,
  today: Schema.Number,
});
export type ImageQuery = typeof ImageQuery.Type;

export const ImagePage = Schema.Struct({ images: Schema.Array(Asset), total: Schema.Number });
export type ImagePage = typeof ImagePage.Type;

function clausesOf(filter: Filter) {
  const clauses: Rule[][] = [];
  for (const rule of filter) {
    const clause = clauses.at(-1);
    if (clause && rule.join === "and") clause.push(rule);
    else clauses.push([rule]);
  }
  return clauses;
}

function matchesRule({ facet, values, negated }: Rule, facts: ImageFacts) {
  const matches = facetMatchers[facet];
  return values.some((value) => matches(value, facts)) !== negated;
}

const usageFacets: ReadonlySet<FacetKey> = new Set(["usedIn", "campaign"]);

export function needsUsage({ filter }: ImageQuery) {
  return filter.some((rule) => usageFacets.has(rule.facet));
}

function filterImages(
  images: readonly Asset[],
  usage: UsageByAsset,
  filter: Filter,
  today: number,
) {
  if (filter.length === 0) return images;
  const clauses = clausesOf(filter);
  return images.filter((image) => {
    const facts = { image, usage: usageOf(usage, image.id), today };
    return clauses.some((clause) => clause.every((rule) => matchesRule(rule, facts)));
  });
}

function sortImages(images: readonly Asset[], { field, direction }: Sorting) {
  const sign = direction === "asc" ? 1 : -1;
  const compare = sortComparers[field];
  return images.toSorted((a, b) => sign * compare(a, b) || byName(a, b));
}

export function queryImages(images: readonly Asset[], usage: UsageByAsset, query: ImageQuery) {
  const filtered = filterImages(images, usage, query.filter, query.today);
  return sortImages(searchImages(filtered, query.search), query.sorting);
}

export class ImageQueryRpcs extends RpcGroup.make(
  Rpc.make("WatchImagePage", {
    payload: { query: ImageQuery, limit: Schema.Number, reveal: Schema.NullOr(Schema.String) },
    success: ImagePage,
    stream: true,
  }),
  Rpc.make("ResolveImages", {
    payload: { query: ImageQuery, except: Schema.Array(Schema.String) },
    success: Schema.Array(NamedAsset),
  }),
) {}
