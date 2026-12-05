import { createFileRoute, redirect } from "@tanstack/react-router";
import { assets } from "#renderer/assets/assets.ts";
import { FilePage } from "#renderer/files/file-page.tsx";
import { FileTitle } from "#renderer/files/file-title.tsx";
import { useOpenFileId } from "#renderer/files/use-open-file-id.ts";
import { useStoreSelection } from "#renderer/store.ts";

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
  const openId = useOpenFileId();
  const file = useStoreSelection(assets, (list) => list?.find(({ id }) => id === openId));
  return file && <FilePage key={file.id} file={file} />;
}
