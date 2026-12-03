import { createFileRoute, redirect } from "@tanstack/react-router";
import { findRememberedItem } from "#renderer/app-shell/section-pages.ts";
import { settingsSections } from "#renderer/settings/settings-sections.ts";

export const Route = createFileRoute("/settings/")({
  beforeLoad: () => {
    const paths = settingsSections.flatMap(({ pages }) => pages.map(({ to }) => to));
    throw redirect({
      to: findRememberedItem("/settings", paths, (to) => to) ?? "/settings/appearance",
    });
  },
});
