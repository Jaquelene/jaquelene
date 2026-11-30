import { getNoteName, type NoteSummary, replaceNoteLinks } from "#bridge/notes.ts";
import type { CampaignNote } from "#main/campaigns/campaign-store.ts";

export function buildBackground(
  campaignNotes: readonly CampaignNote[],
  namedNotes: readonly NoteSummary[],
) {
  return campaignNotes
    .map((note) => ({ ...note, text: replaceNoteLinks(note.text, namedNotes).trim() }))
    .filter(({ text }) => text !== "")
    .map((note) =>
      note.role === "instructions"
        ? note.text
        : `<note name=${JSON.stringify(getNoteName(note))}>\n${note.text}\n</note>`,
    )
    .join("\n\n");
}
