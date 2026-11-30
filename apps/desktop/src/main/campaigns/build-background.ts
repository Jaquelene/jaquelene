import { getNoteName, type NoteSummary, replaceNoteLinks } from "#bridge/notes.ts";
import type { CampaignNote } from "#main/campaigns/campaign-store.ts";

export function buildBackground(
  campaignNotes: readonly CampaignNote[],
  namedNotes: readonly NoteSummary[],
) {
  return campaignNotes
    .flatMap((note) => {
      const text = replaceNoteLinks(note.text, namedNotes).trim();
      if (text === "") return [];
      if (note.role === "instructions") return text;
      return `<note name=${JSON.stringify(getNoteName(note))}>\n${text}\n</note>`;
    })
    .join("\n\n");
}
