import AiImageIcon from "@hugeicons-pro/core-stroke-rounded/AiImageIcon";
import ArrowDown01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowDown01Icon";
import ClipboardPasteIcon from "@hugeicons-pro/core-stroke-rounded/ClipboardPasteIcon";
import FolderOpenIcon from "@hugeicons-pro/core-stroke-rounded/FolderOpenIcon";
import ImageAdd02Icon from "@hugeicons-pro/core-stroke-rounded/ImageAdd02Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Button } from "@jaquelene/ui/button";
import { Kbd } from "@jaquelene/ui/kbd";
import type { Shortcut } from "@jaquelene/ui/keyboard";
import { Menu } from "@jaquelene/ui/menu";
import { useStartImageChat } from "#renderer/assistant/new-chat-draft.ts";
import type { FileAdderProps } from "#renderer/files/file-adder.ts";
import { addClipboardImages, importImages } from "#renderer/images/images.ts";

const pasteShortcut: Shortcut = { key: "v", command: true };

function AddImagesMenu({ folderId, selectedId, onAdded, onLeave }: FileAdderProps) {
  const startImageChat = useStartImageChat();

  function generate() {
    onLeave();
    startImageChat(selectedId === undefined ? [] : [selectedId]);
  }

  return (
    <Menu.Root>
      <Menu.Trigger render={<Button type="button" />}>
        <HugeiconsIcon icon={ImageAdd02Icon} />
        Add
        <HugeiconsIcon icon={ArrowDown01Icon} />
      </Menu.Trigger>
      <Menu.Content align="end">
        <Menu.Item onClick={() => void importImages(folderId).then(onAdded)}>
          <HugeiconsIcon icon={FolderOpenIcon} />
          Import from computer…
        </Menu.Item>
        <Menu.Item onClick={() => void addClipboardImages(folderId).then(onAdded)}>
          <HugeiconsIcon icon={ClipboardPasteIcon} />
          Paste
          <Kbd shortcut={pasteShortcut} className="ml-auto" />
        </Menu.Item>
        <Menu.Separator />
        <Menu.Item onClick={generate}>
          <HugeiconsIcon icon={AiImageIcon} />
          Generate…
        </Menu.Item>
      </Menu.Content>
    </Menu.Root>
  );
}

export const imageAdder = {
  Menu: AddImagesMenu,
  hint: (
    <p className="inline-flex items-center gap-1.5">
      Paste <Kbd shortcut={pasteShortcut} /> or drop one here
    </p>
  ),
  acceptsFiles: true,
};
