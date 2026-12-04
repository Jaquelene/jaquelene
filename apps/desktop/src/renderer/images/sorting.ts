import { Schema } from "effect";
import type { Asset } from "#bridge/assets.ts";
import { getImageName } from "#renderer/assets/assets.ts";
import { createPreference } from "#renderer/preferences/preference.ts";

const SortDirection = Schema.Literals(["asc", "desc"]);
export type SortDirection = typeof SortDirection.Type;

interface SortField {
  label: string;
  first: SortDirection;
  directions: Readonly<Record<SortDirection, string>>;
  compare: (a: Asset, b: Asset) => number;
}

const { compare: compareText } = new Intl.Collator(undefined, { numeric: true });

function byName(a: Asset, b: Asset) {
  return compareText(getImageName(a), getImageName(b));
}

export const sortFields = {
  added: {
    label: "Added",
    first: "desc",
    directions: { desc: "Newest first", asc: "Oldest first" },
    compare: (a, b) => a.createdAt - b.createdAt,
  },
  name: {
    label: "Name",
    first: "asc",
    directions: { asc: "A to Z", desc: "Z to A" },
    compare: byName,
  },
  dimensions: {
    label: "Dimensions",
    first: "desc",
    directions: { desc: "Largest first", asc: "Smallest first" },
    compare: (a, b) => a.width * a.height - b.width * b.height,
  },
} satisfies Record<string, SortField>;

export type SortFieldId = keyof typeof sortFields;

export const sortFieldIds = Object.keys(sortFields) as SortFieldId[];

const Sorting = Schema.Struct({
  field: Schema.Literals(sortFieldIds),
  direction: SortDirection,
});
export type Sorting = typeof Sorting.Type;

export const opposite: Readonly<Record<SortDirection, SortDirection>> = {
  asc: "desc",
  desc: "asc",
};

export function sortedBy(field: SortFieldId): Sorting {
  return { field, direction: sortFields[field].first };
}

export const imageSorting = createPreference("images.sorting", Sorting, sortedBy("added"));

export function sortImages(images: readonly Asset[], { field, direction }: Sorting) {
  const sign = direction === "asc" ? 1 : -1;
  const { compare } = sortFields[field];
  return images.toSorted((a, b) => sign * compare(a, b) || byName(a, b));
}
