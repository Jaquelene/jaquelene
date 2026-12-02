import { getEntryName, type EntrySummary, replaceEntryLinks } from "#bridge/entries.ts";
import type { CampaignEntry } from "#main/campaigns/campaign-store.ts";

export function buildBackground(
  campaignEntries: readonly CampaignEntry[],
  namedEntries: readonly EntrySummary[],
) {
  return campaignEntries
    .flatMap((entry) => {
      const text = replaceEntryLinks(entry.text, namedEntries).trim();
      if (text === "") return [];
      if (entry.role === "instructions") return text;
      return `<entry name=${JSON.stringify(getEntryName(entry))}>\n${text}\n</entry>`;
    })
    .join("\n\n");
}
