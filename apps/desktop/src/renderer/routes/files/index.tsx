import { createFileRoute } from "@tanstack/react-router";
import { FilesPage } from "#renderer/files/files-page.tsx";

export const Route = createFileRoute("/files/")({
  staticData: { title: "Files" },
  component: FilesPage,
});
