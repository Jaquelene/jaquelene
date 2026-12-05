import { createFileRoute, redirect } from "@tanstack/react-router";
import { findRememberedItem } from "#renderer/app-shell/section-pages.ts";
import { campaignLink, campaigns } from "#renderer/campaigns/campaigns.ts";

export const Route = createFileRoute("/_main/")({
  beforeLoad: async ({ buildLocation }) => {
    const links = (await campaigns.load()).map(({ id }) => campaignLink(id));
    const link = findRememberedItem("/_main", links, (option) => buildLocation(option).href);
    throw redirect({ ...(link ?? { to: "/campaigns/new" }), replace: true });
  },
});
