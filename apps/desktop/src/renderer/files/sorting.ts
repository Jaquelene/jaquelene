import { type SortDirection, type SortFieldId, Sorting } from "#bridge/file-query.ts";
import { createPreference } from "#renderer/preferences/preference.ts";

interface SortField {
  label: string;
  first: SortDirection;
  directions: Readonly<Record<SortDirection, string>>;
}

export const sortFields: Record<SortFieldId, SortField> = {
  added: {
    label: "Added",
    first: "desc",
    directions: { desc: "Newest first", asc: "Oldest first" },
  },
  name: { label: "Name", first: "asc", directions: { asc: "A to Z", desc: "Z to A" } },
  dimensions: {
    label: "Dimensions",
    first: "desc",
    directions: { desc: "Largest first", asc: "Smallest first" },
  },
};

export const opposite: Readonly<Record<SortDirection, SortDirection>> = {
  asc: "desc",
  desc: "asc",
};

export function sortedBy(field: SortFieldId): Sorting {
  return { field, direction: sortFields[field].first };
}

export const fileSorting = createPreference("files.sorting", Sorting, sortedBy("added"));
