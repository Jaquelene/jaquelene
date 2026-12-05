import { createFileRoute } from "@tanstack/react-router";
import { SectionLayout } from "#renderer/app-shell/section-layout.tsx";
import { documents } from "#renderer/documents/documents.ts";
import { FilesSidebar } from "#renderer/files/files-sidebar.tsx";
import { folders } from "#renderer/files/folders.ts";
import { imageFiles } from "#renderer/images/images.ts";

export const Route = createFileRoute("/files")({
  staticData: { sidebar: <FilesSidebar /> },
  loader: () => Promise.all([folders.load(), documents.load(), imageFiles.load()]),
  component: SectionLayout,
});
