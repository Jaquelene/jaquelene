import Cancel01Icon from "@hugeicons-pro/core-stroke-rounded/Cancel01Icon";
import PanelRightIcon from "@hugeicons-pro/core-stroke-rounded/PanelRightIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { matchesShortcut } from "@jaquelene/ui/keyboard";
import { Separator } from "@jaquelene/ui/separator";
import { Theater } from "@jaquelene/ui/theater";
import { TooltipButton } from "@jaquelene/ui/tooltip-button";
import { CatchBoundary } from "@tanstack/react-router";
import { Schema } from "effect";
import { type KeyboardEvent, type RefObject, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { getDocumentName } from "#bridge/documents.ts";
import { getEntryName } from "#bridge/entries.ts";
import { LoadError } from "#renderer/app-shell/load-error.tsx";
import { useAssistantHost } from "#renderer/assistant/assistant-host.ts";
import { assistantIcon } from "#renderer/assistant/assistant-icon.ts";
import { AssistantPanel } from "#renderer/assistant/assistant-panel.tsx";
import type { Attachment } from "#renderer/assistant/attachment.ts";
import { assistantShortcut } from "#renderer/assistant/use-assistant-shortcut.ts";
import type { Composer } from "#renderer/chats/composer/index.ts";
import { DocumentDetails } from "#renderer/documents/document-details.tsx";
import { DocumentEditor } from "#renderer/documents/document-editor.tsx";
import { entryCommands } from "#renderer/files/entry-commands.ts";
import { entryIcons } from "#renderer/files/entry-look.tsx";
import { fileReveal } from "#renderer/files/files-view.ts";
import { FolderTrail } from "#renderer/files/folder-trail.tsx";
import { useListedFile } from "#renderer/files/use-listed-file.ts";
import { ItemTitle } from "#renderer/items/item-title.tsx";
import { createPreference, usePreference } from "#renderer/preferences/preference.ts";
import { SidePanelToggle } from "#renderer/side-panel/side-panel-toggle.tsx";
import { FileCards } from "#renderer/viewer/file-cards.tsx";
import { ImageDetails, ImageView } from "#renderer/viewer/image-view.tsx";
import {
  nextShortcut,
  Pager,
  type PagerActions,
  previousShortcut,
  usePager,
} from "#renderer/viewer/pager.tsx";
import { Unavailable } from "#renderer/viewer/unavailable.tsx";
import { useViewedFile, type ViewedFile } from "#renderer/viewer/use-viewed-file.ts";
import { useCloseFile, useShowFile, useViewedFileId } from "#renderer/viewer/viewer-history.ts";
import { rememberVisit } from "#renderer/visits.ts";

const asides = ["details", "assistant"] as const;

const asidePreference = createPreference(
  "viewer.aside",
  Schema.NullOr(Schema.Literals(asides)),
  "details",
);

const arrowKeyOwners =
  "input, textarea, select, [contenteditable], [role=menu], [role=listbox], [role=radiogroup], [role=tablist], [role=slider]";

function ownsArrowKeys(target: EventTarget) {
  return target instanceof Element && target.closest(arrowKeyOwners) !== null;
}

function findPageTurn(event: KeyboardEvent, { onPrevious, onNext }: PagerActions) {
  const isOwn = event.target instanceof Node && event.currentTarget.contains(event.target);
  if (!isOwn || event.altKey || event.shiftKey || ownsArrowKeys(event.target)) return undefined;
  if (matchesShortcut(event.nativeEvent, previousShortcut)) return onPrevious;
  if (matchesShortcut(event.nativeEvent, nextShortcut)) return onNext;
  return undefined;
}

type Listed = NonNullable<ReturnType<typeof useListedFile>>;

function nameOf(viewed: ViewedFile | null | undefined, listed: Listed | undefined) {
  if (listed) return getEntryName(listed);
  return viewed?.kind === "document" ? getDocumentName(viewed.openDocument.get()) : "";
}

function attachmentOf(viewed: ViewedFile, name: string): Attachment {
  return {
    target: { _tag: "File", id: viewed.id },
    name,
    icon: entryIcons[viewed.kind],
    persist: viewed.kind === "document" ? viewed.openDocument.persist : undefined,
  };
}

function FileContent({ viewed }: { viewed: ViewedFile }) {
  if (viewed.kind === "image") return <ImageView imageId={viewed.id} />;
  const { openDocument } = viewed;
  return (
    <DocumentEditor
      openDocument={openDocument}
      autoFocus={openDocument.get().name === "" ? "name" : undefined}
    />
  );
}

function FileDetails({ viewed }: { viewed: ViewedFile }) {
  return (
    <>
      {viewed.kind === "image" ? (
        <ImageDetails imageId={viewed.id} />
      ) : (
        <DocumentDetails openDocument={viewed.openDocument} />
      )}
      <FileCards fileId={viewed.id} provenance={viewed.provenance} />
    </>
  );
}

interface AssistantAsideProps {
  composer: RefObject<Composer.Handle | null>;
  attachment: Attachment;
  autoFocus: boolean;
}

function AssistantAside({ composer, attachment, autoFocus }: AssistantAsideProps) {
  const key = attachment.target.id;

  return (
    <Theater.Aside aria-label="Assistant" className="surface-panel w-96 overflow-hidden rounded-xl">
      <CatchBoundary
        getResetKey={() => key}
        errorComponent={({ error, reset }) => (
          <LoadError label="Couldn’t open the assistant" error={error} onRetry={reset} />
        )}
      >
        <AssistantPanel
          key={key}
          composer={composer}
          attachment={attachment}
          autoFocus={autoFocus}
        />
      </CatchBoundary>
    </Theater.Aside>
  );
}

interface ViewerProps {
  fileId: string;
  isOpen: boolean;
  onClose: () => void;
}

function Viewer({ fileId, isOpen, onClose }: ViewerProps) {
  const viewed = useViewedFile(fileId);
  const pager = usePager(fileId, useShowFile());
  const listed = useListedFile(viewed?.id);
  const name = nameOf(viewed, listed);
  const [aside, setAside] = usePreference(asidePreference);
  const [focusesAssistant, setFocusesAssistant] = useState(false);
  const composer = useRef<Composer.Handle>(null);

  useEffect(() => rememberVisit(fileId), [fileId]);

  function toggleDetails() {
    setAside(aside === "details" ? null : "details");
  }

  function toggleAssistant() {
    if (aside === "assistant") return setAside(null);
    flushSync(() => {
      setAside("assistant");
      setFocusesAssistant(true);
    });
    composer.current?.focus();
  }

  useAssistantHost(toggleAssistant);

  function handleKeyDown(event: KeyboardEvent) {
    const turnPage = pager && findPageTurn(event, pager);
    if (!turnPage) return;
    event.preventDefault();
    turnPage();
  }

  return (
    <Theater.Root open={isOpen} onClose={onClose} onKeyDown={handleKeyDown}>
      <Theater.Header>
        <Theater.Start>{listed && <FolderTrail folderId={listed.folderId} />}</Theater.Start>
        <Theater.Title>
          {listed ? (
            <ItemTitle
              item={{ kind: listed.kind, id: listed.id, name: listed.name }}
              name={name}
              commands={entryCommands}
            />
          ) : (
            <span className="truncate">{name}</span>
          )}
        </Theater.Title>
        <Theater.End>
          {pager && (
            <>
              <Pager {...pager} />
              <Separator />
            </>
          )}
          <SidePanelToggle
            label="Details"
            icon={PanelRightIcon}
            aria-expanded={aside === "details"}
            onClick={toggleDetails}
          />
          <SidePanelToggle
            label="Assistant"
            icon={assistantIcon}
            shortcut={assistantShortcut}
            aria-expanded={aside === "assistant"}
            onClick={toggleAssistant}
          />
          <TooltipButton label="Close" side="bottom" onClick={onClose}>
            <HugeiconsIcon icon={Cancel01Icon} />
          </TooltipButton>
        </Theater.End>
      </Theater.Header>
      <Theater.Body>
        <Theater.Stage>
          {viewed === null ? (
            <Unavailable />
          ) : (
            viewed && <FileContent key={viewed.id} viewed={viewed} />
          )}
        </Theater.Stage>
        {viewed && aside === "details" && (
          <Theater.Aside aria-label="Details" className="w-side-panel overflow-y-auto">
            <FileDetails key={viewed.id} viewed={viewed} />
          </Theater.Aside>
        )}
        {viewed && aside === "assistant" && (
          <AssistantAside
            composer={composer}
            attachment={attachmentOf(viewed, name)}
            autoFocus={focusesAssistant}
          />
        )}
      </Theater.Body>
    </Theater.Root>
  );
}

export function FileViewer() {
  const fileId = useViewedFileId();
  const close = useCloseFile();
  const [shownId, setShownId] = useState(fileId);
  if (fileId !== undefined && fileId !== shownId) setShownId(fileId);

  useEffect(() => {
    if (fileId === undefined && shownId !== undefined) fileReveal.set({ itemId: shownId });
  }, [fileId, shownId]);

  return (
    shownId !== undefined && (
      <Viewer fileId={shownId} isOpen={fileId !== undefined} onClose={close} />
    )
  );
}
