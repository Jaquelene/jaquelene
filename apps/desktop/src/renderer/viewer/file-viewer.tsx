import Cancel01Icon from "@hugeicons-pro/core-stroke-rounded/Cancel01Icon";
import PanelRightIcon from "@hugeicons-pro/core-stroke-rounded/PanelRightIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Button } from "@jaquelene/ui/button";
import { matchesShortcut } from "@jaquelene/ui/keyboard";
import { Separator } from "@jaquelene/ui/separator";
import { Theater } from "@jaquelene/ui/theater";
import { TooltipButton } from "@jaquelene/ui/tooltip-button";
import { Schema } from "effect";
import { type KeyboardEvent, useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { getDocumentName } from "#bridge/documents.ts";
import { getEntryName } from "#bridge/entries.ts";
import { useAssistantHost } from "#renderer/assistant/assistant-host.ts";
import { assistantIcon } from "#renderer/assistant/assistant-icon.ts";
import { AssistantPane } from "#renderer/assistant/assistant-pane.tsx";
import type { Attachment } from "#renderer/assistant/attachment.ts";
import { assistantShortcut } from "#renderer/assistant/use-assistant-shortcut.ts";
import { BackIcon } from "#renderer/back-icon.tsx";
import type { Composer } from "#renderer/chats/composer/index.ts";
import { DocumentDetails } from "#renderer/documents/document-details.tsx";
import { DocumentEditor } from "#renderer/documents/document-editor.tsx";
import { entryCommands } from "#renderer/files/entry-commands.ts";
import { entryIcons } from "#renderer/files/entry-look.tsx";
import { fileReveal } from "#renderer/files/files-view.ts";
import { useListedFile } from "#renderer/files/use-listed-file.ts";
import { CommandMenuItems } from "#renderer/items/item-command.tsx";
import { OptionsMenu } from "#renderer/options-menu.tsx";
import { createPreference, usePreference } from "#renderer/preferences/preference.ts";
import { PanelCardSurface } from "#renderer/side-panel/panel-card.tsx";
import { SidePanelToggle } from "#renderer/side-panel/side-panel-toggle.tsx";
import { FileCards } from "#renderer/viewer/file-cards.tsx";
import { ImageDetails, ImageView, usePreloadImage } from "#renderer/viewer/image-view.tsx";
import { ListingNavigation } from "#renderer/viewer/listing-navigation.tsx";
import {
  nextShortcut,
  Pager,
  type PagerActions,
  previousShortcut,
  usePager,
} from "#renderer/viewer/pager.tsx";
import { Unavailable } from "#renderer/viewer/unavailable.tsx";
import { useViewedFile, type ViewedFile } from "#renderer/viewer/use-viewed-file.ts";
import { ViewerAside, ViewerBody } from "#renderer/viewer/viewer-aside.tsx";
import { useCloseFile, useShowFile, useViewedFileId } from "#renderer/viewer/viewer-history.ts";
import { useViewerListing } from "#renderer/viewer/viewer-listing.ts";
import { rememberVisit } from "#renderer/visits.ts";

const asides = ["details", "assistant"] as const;

const asidePreference = createPreference(
  "viewer.aside",
  Schema.NullOr(Schema.Literals(asides)),
  "details",
);

const arrowKeyOwners =
  "input, textarea, select, [contenteditable], [role=menu], [role=listbox], [role=radiogroup], [role=tablist], [role=slider], [role=separator]";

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

function Viewer({ fileId, onClose }: { fileId: string; onClose: () => void }) {
  const viewed = useViewedFile(fileId);
  const showFile = useShowFile();
  const pager = usePager(useViewerListing(fileId), fileId, showFile);
  const listed = useListedFile(viewed?.id);
  const name = nameOf(viewed, listed);
  const attachment = useMemo(() => viewed && attachmentOf(viewed, name), [viewed, name]);
  const [aside, setAside] = usePreference(asidePreference);
  const [focusesAssistant, setFocusesAssistant] = useState(false);
  const composer = useRef<Composer.Handle>(null);

  useEffect(() => rememberVisit(fileId), [fileId]);
  usePreloadImage(pager?.previousId);
  usePreloadImage(pager?.nextId);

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
    <Theater.Root onClose={onClose} onKeyDown={handleKeyDown}>
      <Theater.Header>
        <Theater.Start>
          <Button variant="ghost" onClick={onClose}>
            <BackIcon />
            Back
          </Button>
        </Theater.Start>
        <Theater.Title>
          <span className="truncate">{name}</span>
        </Theater.Title>
        <Theater.End>
          {pager && aside !== "details" && (
            <>
              <Pager onPrevious={pager.onPrevious} onNext={pager.onNext} />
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
          {listed && (
            <OptionsMenu label={`Options for ${name}`} align="end">
              <CommandMenuItems
                commands={entryCommands}
                count={1}
                onRun={(command) =>
                  command.run([{ kind: listed.kind, id: listed.id, name: listed.name }])
                }
              />
            </OptionsMenu>
          )}
          <TooltipButton label="Close" side="bottom" onClick={onClose}>
            <HugeiconsIcon icon={Cancel01Icon} />
          </TooltipButton>
        </Theater.End>
      </Theater.Header>
      <ViewerBody>
        {(availableWidth) => (
          <>
            <Theater.Stage>
              {viewed === null ? (
                <Unavailable />
              ) : (
                viewed && <FileContent key={viewed.id} viewed={viewed} />
              )}
            </Theater.Stage>
            {(pager || viewed) && aside === "details" && (
              <ViewerAside pane="details" availableWidth={availableWidth}>
                <PanelCardSurface value="panel">
                  {pager && (
                    <ListingNavigation
                      listing={pager.listing}
                      index={pager.index}
                      onPrevious={pager.onPrevious}
                      onNext={pager.onNext}
                      onShow={showFile}
                    />
                  )}
                  {viewed && <FileDetails key={viewed.id} viewed={viewed} />}
                </PanelCardSurface>
              </ViewerAside>
            )}
            {attachment && aside === "assistant" && (
              <ViewerAside pane="assistant" availableWidth={availableWidth}>
                <AssistantPane
                  composer={composer}
                  attachment={attachment}
                  autoFocus={focusesAssistant}
                />
              </ViewerAside>
            )}
          </>
        )}
      </ViewerBody>
    </Theater.Root>
  );
}

export function FileViewer() {
  const fileId = useViewedFileId();
  const close = useCloseFile();
  const lastViewedId = useRef<string>(undefined);

  useEffect(() => {
    if (fileId !== undefined) {
      lastViewedId.current = fileId;
    } else if (lastViewedId.current !== undefined) {
      fileReveal.set({ itemId: lastViewedId.current });
      lastViewedId.current = undefined;
    }
  }, [fileId]);

  return fileId !== undefined && <Viewer fileId={fileId} onClose={close} />;
}
