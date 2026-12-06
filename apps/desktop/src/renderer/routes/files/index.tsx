import { createFileRoute } from "@tanstack/react-router";
import { FilesPage } from "#renderer/files/files-page.tsx";
import { FolderTitle } from "#renderer/files/folder-title.tsx";

export const Route = createFileRoute("/files/")({
  staticData: { title: <FolderTitle /> },
  component: () => <FilesPage folderId={null} />,
});
