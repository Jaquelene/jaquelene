import { Button } from "@jaquelene/ui/button";
import { useOpenNewDocument } from "#renderer/documents/use-open-new-document.ts";

export function NoDocuments() {
  const openNewDocument = useOpenNewDocument();

  return (
    <div className="grid h-full place-content-center justify-items-center gap-4">
      <div className="grid justify-items-center gap-0.5">
        <h2 className="font-medium">No documents yet</h2>
        <p className="text-muted">Write down characters, places, rules or anything else</p>
      </div>
      <Button onClick={openNewDocument}>New document</Button>
    </div>
  );
}
