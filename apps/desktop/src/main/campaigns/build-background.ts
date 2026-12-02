import { getNoteName } from "#bridge/notes.ts";
import type { CampaignNote } from "#main/campaigns/campaign-store.ts";

export function buildBackground(
  campaignNotes: readonly CampaignNote[],
  replaceLinks: (text: string) => string,
) {
  return campaignNotes
    .flatMap((note) => {
      const text = replaceLinks(note.text).trim();
      if (text === "") return [];
      if (note.role === "instructions") return text;
      return `<note name=${JSON.stringify(getNoteName(note))}>\n${text}\n</note>`;
    })
    .join("\n\n");
}
