import { createFileRoute, redirect } from "@tanstack/react-router";
import { EntryPage } from "#renderer/entries/entry-page.tsx";
import { EntryTitle } from "#renderer/entries/entry-title.tsx";
import { loadEntry } from "#renderer/entries/entries.ts";

export const Route = createFileRoute("/library/entries/$entryId")({
  staticData: { title: <EntryTitle /> },
  preload: false,
  gcTime: 0,
  loader: async ({ params: { entryId }, abortController: { signal } }) => {
    const entry = await loadEntry(entryId, signal);
    if (!entry) throw redirect({ to: "/library", replace: true });
    return entry;
  },
  component: Entry,
});

function Entry() {
  const loadedEntry = Route.useLoaderData();
  return <EntryPage key={loadedEntry.get().id} loadedEntry={loadedEntry} />;
}
