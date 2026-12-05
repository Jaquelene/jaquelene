import { createFileRoute, redirect } from "@tanstack/react-router";
import { callBackend } from "#renderer/backend/client.ts";
import { FilePage } from "#renderer/files/file-page.tsx";
import { FileTitle } from "#renderer/files/file-title.tsx";
import { useOpenFile } from "#renderer/files/use-open-file.ts";
import { imageFiles } from "#renderer/images/images.ts";

export const Route = createFileRoute("/files/$fileId")({
  staticData: { title: <FileTitle /> },
  loader: async ({ params: { fileId } }) => {
    if (!(await imageFiles.load()).some(({ id }) => id === fileId)) {
      throw redirect({ to: "/files", replace: true });
    }
    return callBackend((backend) => backend.GetImageProvenance({ id: fileId }));
  },
  component: File,
});

function File() {
  const file = useOpenFile();
  const provenance = Route.useLoaderData();
  return file && <FilePage file={file} provenance={provenance} />;
}
