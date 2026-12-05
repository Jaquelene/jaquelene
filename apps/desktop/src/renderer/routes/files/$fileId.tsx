import { createFileRoute, redirect } from "@tanstack/react-router";
import { assets } from "#renderer/assets/assets.ts";
import { callBackend } from "#renderer/backend/client.ts";
import { FilePage } from "#renderer/files/file-page.tsx";
import { FileTitle } from "#renderer/files/file-title.tsx";
import { useOpenFile } from "#renderer/files/use-open-file.ts";

export const Route = createFileRoute("/files/$fileId")({
  staticData: { title: <FileTitle /> },
  loader: async ({ params: { fileId } }) => {
    if (!(await assets.load()).some(({ id }) => id === fileId)) {
      throw redirect({ to: "/files", replace: true });
    }
    return callBackend((backend) => backend.GetProvenance({ assetId: fileId }));
  },
  component: File,
});

function File() {
  const file = useOpenFile();
  const provenance = Route.useLoaderData();
  return file && <FilePage file={file} provenance={provenance} />;
}
