import ArrowLeft02Icon from "@hugeicons-pro/core-stroke-rounded/ArrowLeft02Icon";
import BookOpen01Icon from "@hugeicons-pro/core-stroke-rounded/BookOpen01Icon";
import Cancel01Icon from "@hugeicons-pro/core-stroke-rounded/Cancel01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Dialog } from "@jaquelene/ui/dialog";
import { TooltipButton } from "@jaquelene/ui/tooltip-button";
import { useNavigate, useRouter } from "@tanstack/react-router";
import { useEffect, useState, useSyncExternalStore } from "react";
import { getDocumentName } from "#bridge/documents.ts";
import { HeaderActionsTarget } from "#renderer/app-shell/header-actions.tsx";
import { deleteDocumentsPrompt } from "#renderer/documents/delete-documents-dialog.tsx";
import {
  closeDocumentDialog,
  documentDialog,
  openDocumentDialog,
} from "#renderer/documents/document-dialog-state.ts";
import { DocumentWorkspace } from "#renderer/documents/document-workspace.tsx";
import {
  documentLink,
  documents,
  librarySource,
  type OpenDocument,
} from "#renderer/documents/documents.ts";
import type { FinalFocus } from "#renderer/final-focus.ts";
import { ItemTitle } from "#renderer/items/item-title.tsx";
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
  const [actions, setActions] = useState<HTMLElement | null>(null);
  const { id, name: initialName } = openDocument.get();
  const name = getDocumentName({
    name: useSyncExternalStore(openDocument.subscribe, () => openDocument.get().name),
  });
  const isInLibrary =
    useStore(documents)?.some((summary) => summary.id === id) &&
    openDocument.source === librarySource;

  return (
    <Dialog.Content
      aria-label={name}
      initialFocus={false}
      finalFocus={finalFocus}
      className="flex h-full w-full flex-col"
    >
      <header className="flex h-12 shrink-0 items-center gap-1 border-b border-line px-3">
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
            <ItemTitle id={id} name={name} deletePrompt={deleteDocumentsPrompt} />
          ) : (
            <span className="block truncate">{name}</span>
          )}
        </div>
        <div ref={setActions} className="flex shrink-0 items-center" />
        {isInLibrary && (
          <TooltipButton label="Open in Library" onClick={() => void navigate(documentLink(id))}>
            <HugeiconsIcon icon={BookOpen01Icon} />
          </TooltipButton>
        )}
        <TooltipButton label="Close" onClick={closeDocumentDialog}>
          <HugeiconsIcon icon={Cancel01Icon} />
        </TooltipButton>
      </header>
      <div className="min-h-0 flex-1">
        <HeaderActionsTarget value={actions}>
          <DocumentWorkspace
            key={id}
            openDocument={openDocument}
            autoFocus={initialName === "" ? "name" : "text"}
          />
        </HeaderActionsTarget>
      </div>
    </Dialog.Content>
  );
}
