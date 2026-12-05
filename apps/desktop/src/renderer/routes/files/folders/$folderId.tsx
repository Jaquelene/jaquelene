import { createFileRoute, redirect } from "@tanstack/react-router";
import { FilesPage } from "#renderer/files/files-page.tsx";
import { FolderTitle } from "#renderer/files/folder-title.tsx";
import { folders } from "#renderer/files/folders.ts";

export const Route = createFileRoute("/files/folders/$folderId")({
  staticData: { title: <FolderTitle /> },
  loader: async ({ params: { folderId } }) => {
    if (!(await folders.load()).some(({ id }) => id === folderId)) {
      throw redirect({ to: "/files", replace: true });
    }
  },
  component: Folder,
});

function Folder() {
  const { folderId } = Route.useParams();
  return <FilesPage key={folderId} folderId={folderId} />;
}
