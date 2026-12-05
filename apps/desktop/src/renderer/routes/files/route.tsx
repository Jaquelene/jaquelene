import { createFileRoute } from "@tanstack/react-router";
import { SectionLayout } from "#renderer/app-shell/section-layout.tsx";
import { FilesSidebar } from "#renderer/files/files-sidebar.tsx";

export const Route = createFileRoute("/files")({
  staticData: { sidebar: <FilesSidebar /> },
  component: SectionLayout,
});
