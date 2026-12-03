import ArrowRight01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowRight01Icon";
import Folder01Icon from "@hugeicons-pro/core-stroke-rounded/Folder01Icon";
import FolderAddIcon from "@hugeicons-pro/core-stroke-rounded/FolderAddIcon";
import FolderEditIcon from "@hugeicons-pro/core-stroke-rounded/FolderEditIcon";
import FolderMoveToIcon from "@hugeicons-pro/core-stroke-rounded/FolderMoveToIcon";
import FolderRemoveIcon from "@hugeicons-pro/core-stroke-rounded/FolderRemoveIcon";
import MoreHorizontalIcon from "@hugeicons-pro/core-stroke-rounded/MoreHorizontalIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { ContextMenu } from "@jaquelene/ui/context-menu";
import { Menu } from "@jaquelene/ui/menu";
import { Nav } from "@jaquelene/ui/nav";
import { moveDocuments } from "#renderer/documents/documents.ts";
import { folderDialog } from "#renderer/documents/folder-dialog.tsx";
import type { ListItem } from "#renderer/items/list-item.ts";

export interface FiledItem extends ListItem {
  folder: string | null;
}

interface MoveProps {
  items: readonly FiledItem[];
  folders: readonly string[];
}

export function MoveToFolderItems({ items, folders }: MoveProps) {
  const documentIds = items.map(({ id }) => id);
  const newFolder = () =>
    folderDialog.openWithPayload({ title: "New folder", action: "Move", folder: "", documentIds });

  return (
    <>
      {folders.length === 0 ? (
        <Menu.Item onClick={newFolder}>
          <HugeiconsIcon icon={FolderAddIcon} />
          Move to new folder…
        </Menu.Item>
      ) : (
        <Menu.SubmenuRoot>
          <Menu.SubmenuTrigger>
            <HugeiconsIcon icon={FolderMoveToIcon} />
            Move to folder
            <HugeiconsIcon icon={ArrowRight01Icon} className="ml-auto" />
          </Menu.SubmenuTrigger>
          <Menu.Content>
            {folders.map((folder) => (
              <Menu.Item
                key={folder}
                disabled={items.every((item) => item.folder === folder)}
                onClick={() => moveDocuments(documentIds, folder)}
              >
                <HugeiconsIcon icon={Folder01Icon} />
                <span className="truncate">{folder}</span>
              </Menu.Item>
            ))}
            <Menu.Item onClick={newFolder}>
              <HugeiconsIcon icon={FolderAddIcon} />
              New folder…
            </Menu.Item>
          </Menu.Content>
        </Menu.SubmenuRoot>
      )}
      {items.some((item) => item.folder !== null) && (
        <Menu.Item onClick={() => moveDocuments(documentIds, null)}>
          <HugeiconsIcon icon={FolderRemoveIcon} />
          Remove from folder
        </Menu.Item>
      )}
    </>
  );
}

interface HeadingProps {
  folder: string;
  documentIds: readonly string[];
}

export function FolderHeading({ folder, documentIds }: HeadingProps) {
  const menuItems = (
    <>
      <Menu.Item
        onClick={() =>
          folderDialog.openWithPayload({
            title: "Rename folder",
            action: "Rename",
            folder,
            documentIds,
          })
        }
      >
        <HugeiconsIcon icon={FolderEditIcon} />
        Rename folder…
      </Menu.Item>
      <Menu.Item onClick={() => moveDocuments(documentIds, null)}>
        <HugeiconsIcon icon={FolderRemoveIcon} />
        Remove folder
      </Menu.Item>
    </>
  );

  return (
    <ContextMenu.Root>
      <ContextMenu.Trigger render={<Nav.Row className="pt-4" />}>
        <div className="flex h-7 items-center px-2 text-muted">
          <span className="truncate pr-5">{folder}</span>
        </div>
        <Menu.Root>
          <Menu.Trigger
            render={
              <Nav.RowAction aria-label={`Options for ${folder}`} className="top-auto bottom-1" />
            }
          >
            <HugeiconsIcon icon={MoreHorizontalIcon} />
          </Menu.Trigger>
          <Menu.Content>{menuItems}</Menu.Content>
        </Menu.Root>
      </ContextMenu.Trigger>
      <ContextMenu.Content>{menuItems}</ContextMenu.Content>
    </ContextMenu.Root>
  );
}
