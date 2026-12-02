import { createFileRoute, redirect } from "@tanstack/react-router";
import { NoEntries } from "#renderer/entries/no-entries.tsx";
import { loadEntrySummaries } from "#renderer/entries/entries.ts";

export const Route = createFileRoute("/library/")({
  staticData: { title: "Library" },
  preload: false,
  gcTime: 0,
  loader: async ({ abortController: { signal } }) => {
    const [entry] = await loadEntrySummaries(signal);
    if (!entry) return;
    throw redirect({
      to: "/library/entries/$entryId",
      params: { entryId: entry.id },
      replace: true,
    });
  },
  component: NoEntries,
});
