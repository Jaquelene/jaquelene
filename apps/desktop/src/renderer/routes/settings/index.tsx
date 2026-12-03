import { createFileRoute, redirect } from "@tanstack/react-router";
import { sectionPages } from "#renderer/app-shell/section-pages.ts";

export const Route = createFileRoute("/settings/")({
  beforeLoad: () => {
    const href = sectionPages.get()["/settings"];
    throw href ? redirect({ to: ".", href }) : redirect({ to: "/settings/appearance" });
  },
});
