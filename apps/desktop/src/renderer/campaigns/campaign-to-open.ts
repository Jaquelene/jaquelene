import type { LinkOptions } from "@tanstack/react-router";
import { findRememberedItem } from "#renderer/app-shell/section-pages.ts";
import { campaignLink, campaigns } from "#renderer/campaigns/campaigns.ts";
import { lastPlayed } from "#renderer/statistics/last-played.ts";

export async function findCampaignToOpen(
  getHref: (link: LinkOptions) => string,
  skippedIds: readonly string[] = [],
) {
  await Promise.all([campaigns.load(), lastPlayed.load()]);
  const playedAt = lastPlayed.get() ?? {};
  const candidates = (campaigns.get() ?? []).filter(({ id }) => !skippedIds.includes(id));
  const campaign =
    findRememberedItem("/_main", candidates, ({ id }) => getHref(campaignLink(id))) ??
    candidates.toSorted((a, b) => (playedAt[b.id] ?? 0) - (playedAt[a.id] ?? 0))[0];
  return campaign && campaignLink(campaign.id);
}
