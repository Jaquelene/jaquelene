import { createFileRoute, redirect } from "@tanstack/react-router";
import { sectionPages } from "#renderer/app-shell/section-pages.ts";
import { settingsSections } from "#renderer/settings/settings-sections.ts";

export const Route = createFileRoute("/settings/")({
  beforeLoad: () => {
    const remembered = sectionPages.get()["/settings"];
    const paths = settingsSections.flatMap(({ pages }) => pages.map(({ to }) => to));
    throw redirect({ to: paths.find((to) => to === remembered) ?? "/settings/appearance" });
  },
});
