import { Schema } from "effect";
import { Rpc, RpcGroup } from "effect/rpc";

export const EntrySummary = Schema.Struct({
  id: Schema.String,
  name: Schema.String,
});
export type EntrySummary = typeof EntrySummary.Type;

export const Entry = Schema.Struct({
  ...EntrySummary.fields,
  text: Schema.String,
});
export type Entry = typeof Entry.Type;

export const defaultEntryName = "Untitled";

export function getEntryName({ name }: EntrySummary) {
  return name.trim() || defaultEntryName;
}

export const entryUrlPrefix = "entry:";
const linkText = String.raw`(?:\\.|[^\\[\]])*`;
const entryLink = new RegExp(
  String.raw`\[(${linkText}(?:\[${linkText}\]${linkText})*)\]\(${entryUrlPrefix}([^()\s]+)\)`,
  "g",
);

export function getEntryUrl(id: string) {
  return entryUrlPrefix + id;
}

export function findEntryId(url: string) {
  return url.startsWith(entryUrlPrefix) ? url.slice(entryUrlPrefix.length) : undefined;
}

export function findLinkedEntryIds(text: string) {
  return Array.from(text.matchAll(entryLink), ([, , id]) => id);
}

export function replaceEntryLinks(text: string, entries: readonly EntrySummary[]) {
  return text.replace(entryLink, (_link, label: string, id: string) => {
    const entry = entries.find((candidate) => candidate.id === id);
    return entry ? getEntryName(entry) : label.replace(/\\(.)/g, "$1");
  });
}

const EntryTargets = { entryIds: Schema.Array(Schema.String) };

export class EntryRpcs extends RpcGroup.make(
  Rpc.make("WatchEntries", { success: Schema.Array(EntrySummary), stream: true }),
  Rpc.make("GetEntry", { payload: { id: Schema.String }, success: Schema.NullOr(Entry) }),
  Rpc.make("CreateEntry", { payload: Entry.fields }),
  Rpc.make("SaveEntry", { payload: Entry.fields }),
  Rpc.make("CountLinkingEntries", { payload: EntryTargets, success: Schema.Number }),
  Rpc.make("DeleteEntries", { payload: EntryTargets }),
) {}
