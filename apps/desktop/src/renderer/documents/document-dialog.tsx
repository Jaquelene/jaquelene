import ArrowLeft02Icon from "@hugeicons-pro/core-stroke-rounded/ArrowLeft02Icon";
import BookOpen01Icon from "@hugeicons-pro/core-stroke-rounded/BookOpen01Icon";
import Cancel01Icon from "@hugeicons-pro/core-stroke-rounded/Cancel01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Dialog } from "@jaquelene/ui/dialog";
import { TooltipButton } from "@jaquelene/ui/tooltip-button";
import { useNavigate, useRouter } from "@tanstack/react-router";
import { useEffect } from "react";
import { getDocumentName } from "#bridge/documents.ts";
import { deleteDocumentsPrompt } from "#renderer/documents/delete-documents-dialog.tsx";
import { DocumentDetails } from "#renderer/documents/document-details.tsx";
import {
  closeDocumentDialog,
  documentDialog,
  openDocumentDialog,
} from "#renderer/documents/document-dialog-state.ts";
import { DocumentEditor } from "#renderer/documents/document-editor.tsx";
import {
  documentLink,
  documents,
  librarySource,
  type OpenDocument,
} from "#renderer/documents/documents.ts";
import type { FinalFocus } from "#renderer/final-focus.ts";
import { ItemTitle } from "#renderer/items/item-title.tsx";
import { SidePanelPopover } from "#renderer/side-panel/side-panel-popover.tsx";
import { useStore } from "#renderer/store.ts";

export function DocumentDialog() {
  const router = useRouter();
  const { isOpen, trail, finalFocus } = useStore(documentDialog);
  const openDocument = trail.at(-1);

  useEffect(() => router.subscribe("onBeforeNavigate", closeDocumentDialog), [router]);

  return (
    <Dialog.Root open={isOpen} onOpenChange={(open) => !open && closeDocumentDialog()}>
      {openDocument && (
        <DocumentDialogContent
          openDocument={openDocument}
          previous={trail.at(-2)}
          finalFocus={finalFocus}
        />
      )}
    </Dialog.Root>
  );
}

interface ContentProps {
  openDocument: OpenDocument;
  previous: OpenDocument | undefined;
  finalFocus: FinalFocus;
}

function DocumentDialogContent({ openDocument, previous, finalFocus }: ContentProps) {
  const navigate = useNavigate();
  const document = useStore(openDocument);
  const name = getDocumentName(document);
  const isInLibrary =
    useStore(documents)?.some(({ id }) => id === document.id) &&
    openDocument.source === librarySource;

  return (
    <Dialog.Content
      aria-label={name}
      initialFocus={false}
      finalFocus={finalFocus}
      className="grid h-180 max-h-full w-190 grid-rows-[auto_minmax(0,1fr)]"
    >
      <header className="flex h-12 items-center gap-1 px-3">
        {previous && (
          <TooltipButton
            label="Back"
            onClick={() => void openDocumentDialog(previous.source, previous.get().id)}
          >
            <HugeiconsIcon icon={ArrowLeft02Icon} />
          </TooltipButton>
        )}
        <div className="mr-auto min-w-0 pl-1 font-medium">
          {isInLibrary ? (
            <ItemTitle id={document.id} name={name} deletePrompt={deleteDocumentsPrompt} />
          ) : (
            <span className="block truncate">{name}</span>
          )}
        </div>
        <SidePanelPopover label="Document details">
          <DocumentDetails openDocument={openDocument} />
        </SidePanelPopover>
        {isInLibrary && (
          <TooltipButton
            label="Open in Library"
            onClick={() => void navigate(documentLink(document.id))}
          >
            <HugeiconsIcon icon={BookOpen01Icon} />
          </TooltipButton>
        )}
        <TooltipButton label="Close" onClick={closeDocumentDialog}>
          <HugeiconsIcon icon={Cancel01Icon} />
        </TooltipButton>
      </header>
      <DocumentEditor
        key={document.id}
        openDocument={openDocument}
        autoFocus={document.name === "" ? "name" : "text"}
      />
    </Dialog.Content>
  );
}
