import AiImageIcon from "@hugeicons-pro/core-stroke-rounded/AiImageIcon";
import ClipboardPasteIcon from "@hugeicons-pro/core-stroke-rounded/ClipboardPasteIcon";
import FilePlusIcon from "@hugeicons-pro/core-stroke-rounded/FilePlusIcon";
import FolderAddIcon from "@hugeicons-pro/core-stroke-rounded/FolderAddIcon";
import FolderOpenIcon from "@hugeicons-pro/core-stroke-rounded/FolderOpenIcon";
import type { IconSvgElement } from "@hugeicons/react";
import type { Shortcut } from "@jaquelene/ui/keyboard";
import { toasts } from "@jaquelene/ui/toast";
import type { AssistantAttachment } from "#bridge/assistant.ts";
import type { EntryKind } from "#bridge/entries.ts";
import type { NamedFile } from "#bridge/files.ts";
import { useStartImageChat } from "#renderer/assistant/new-chat-draft.ts";
import { createDraftDocument } from "#renderer/documents/documents.ts";
import { createFolder } from "#renderer/files/folders.ts";
import { addClipboardImages, importImages } from "#renderer/images/images.ts";
import { nameDialog } from "#renderer/name-dialog.tsx";
import { useOpenFile } from "#renderer/viewer/viewer-history.ts";

export const pasteShortcut: Shortcut = { key: "v", command: true };

export type AddActionId = "document" | "folder" | "import" | "paste" | "generate";

export interface AddAction {
  readonly id: AddActionId;
  readonly label: string;
  readonly icon: IconSvgElement;
  readonly adds: EntryKind;
  readonly shortcut?: Shortcut;
  readonly run: () => void;
}

interface AddTarget {
  folderId: string | null;
  onAdded: (added: readonly { id: string }[]) => void;
  onCreated?: (file: NamedFile) => void;
  onLeave?: () => void;
  imageIds?: readonly string[];
  attachment?: AssistantAttachment | undefined;
}

function newFolder(parentId: string | null, onAdded: AddTarget["onAdded"]) {
  nameDialog.openWithPayload({
    title: "New folder",
    label: "Folder name",
    action: "Create",
    name: "",
    submit: (name) =>
      void createFolder(name, parentId).then(
        (id) => onAdded([{ id }]),
        () => toasts.add({ title: "Couldn’t create the folder. Try again." }),
      ),
  });
}

export function useAddActions({
  folderId,
  onAdded,
  onCreated,
  onLeave,
  imageIds = [],
  attachment,
}: AddTarget): readonly AddAction[] {
  const openFile = useOpenFile();
  const startImageChat = useStartImageChat();

  function leaving(run: () => void) {
    return () => {
      onLeave?.();
      run();
    };
  }

  return [
    {
      id: "document",
      label: "New document",
      icon: FilePlusIcon,
      adds: "document",
      run: leaving(() => openFile(createDraftDocument(folderId, onCreated))),
    },
    {
      id: "folder",
      label: "New folder…",
      icon: FolderAddIcon,
      adds: "folder",
      run: () => newFolder(folderId, onAdded),
    },
    {
      id: "import",
      label: "Import files…",
      icon: FolderOpenIcon,
      adds: "image",
      run: () => void importImages(folderId).then(onAdded),
    },
    {
      id: "paste",
      label: "Paste",
      icon: ClipboardPasteIcon,
      adds: "image",
      shortcut: pasteShortcut,
      run: () => void addClipboardImages(folderId).then(onAdded),
    },
    {
      id: "generate",
      label: "Generate image…",
      icon: AiImageIcon,
      adds: "image",
      run: leaving(() => startImageChat(imageIds, attachment)),
    },
  ];
}

export function pickAddActions(actions: readonly AddAction[], ids: readonly AddActionId[]) {
  return actions.filter(({ id }) => ids.includes(id));
}
