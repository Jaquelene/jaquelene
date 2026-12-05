import { createFileRoute, redirect } from "@tanstack/react-router";
import { assets } from "#renderer/assets/assets.ts";
import { FilePage } from "#renderer/files/file-page.tsx";
import { FileTitle } from "#renderer/files/file-title.tsx";
import { useOpenFile } from "#renderer/files/use-open-file.ts";

export const Route = createFileRoute("/files/$fileId")({
  staticData: { title: <FileTitle /> },
  loader: async ({ params: { fileId } }) => {
    if (!(await assets.load()).some(({ id }) => id === fileId)) {
      throw redirect({ to: "/files", replace: true });
    }
  },
  component: File,
});

function File() {
  const file = useOpenFile();
  return file && <FilePage file={file} />;
}
