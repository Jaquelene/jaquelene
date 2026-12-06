import { createFileRoute, redirect } from "@tanstack/react-router";
import { useEffect } from "react";
import { callBackend } from "#renderer/backend/client.ts";
import { DocumentPage } from "#renderer/documents/document-page.tsx";
import { documents, loadDocument } from "#renderer/documents/documents.ts";
import { FileTitle } from "#renderer/files/file-title.tsx";
import { fileReveal } from "#renderer/files/files-view.ts";
import { ImagePage } from "#renderer/files/image-page.tsx";
import { useOpenImage } from "#renderer/files/use-open-file.ts";
import { imageFiles } from "#renderer/images/images.ts";
import { rememberVisit } from "#renderer/visits.ts";

export const Route = createFileRoute("/files/$fileId")({
  staticData: { title: <FileTitle /> },
  gcTime: 0,
  loader: async ({ params: { fileId } }) => {
    const loadProvenance = () =>
      callBackend((backend) => backend.GetFileProvenance({ id: fileId }));
    if ((await documents.load()).some(({ id }) => id === fileId)) {
      const [openDocument, provenance] = await Promise.all([
        loadDocument(fileId),
        loadProvenance(),
      ]);
      if (openDocument) return { kind: "document" as const, openDocument, provenance };
    }
    if ((await imageFiles.load()).some(({ id }) => id === fileId)) {
      return { kind: "image" as const, provenance: await loadProvenance() };
    }
    throw redirect({ to: "/files", replace: true });
  },
  component: File,
});

function File() {
  const { fileId } = Route.useParams();
  const loaded = Route.useLoaderData();
  const image = useOpenImage();
  useEffect(() => {
    fileReveal.set({ itemId: fileId });
    rememberVisit(fileId);
  }, [fileId]);
  if (loaded.kind === "document") {
    const { openDocument, provenance } = loaded;
    return (
      <DocumentPage
        key={openDocument.get().id}
        loadedDocument={openDocument}
        provenance={provenance}
      />
    );
  }
  return image && <ImagePage image={image} provenance={loaded.provenance} />;
}
