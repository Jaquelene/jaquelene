import { HugeiconsIcon } from "@hugeicons/react";
import { Breadcrumbs } from "@jaquelene/ui/breadcrumbs";
import { Link } from "@tanstack/react-router";
import type { ReactElement, ReactNode } from "react";
import { getFolderName } from "#bridge/folders.ts";
import { filesIcon } from "#renderer/files/files-icon.ts";
import { folderLink, rootFolderName, useFolderTrail } from "#renderer/files/folders.ts";

interface Props {
  folderId: string | null;
  linkTo?: (folderId: string | null) => ReactElement;
  children?: ReactNode;
}

function routeTo(folderId: string | null) {
  return <Link {...folderLink(folderId)} />;
}

export function FolderTrail({ folderId, linkTo = routeTo, children }: Props) {
  const trail = useFolderTrail(folderId);
  const isCurrent = (index: number) => !children && index === trail.length - 1;

  return (
    <Breadcrumbs.Root>
      <Breadcrumbs.Item
        render={linkTo(null)}
        aria-current={!children && trail.length === 0 ? "page" : undefined}
      >
        <HugeiconsIcon icon={filesIcon} className="size-4 shrink-0" />
        {rootFolderName}
      </Breadcrumbs.Item>
      {trail.map((folder, index) => (
        <Breadcrumbs.Item
          key={folder.id}
          render={linkTo(folder.id)}
          aria-current={isCurrent(index) ? "page" : undefined}
        >
          <span className="truncate">{getFolderName(folder)}</span>
        </Breadcrumbs.Item>
      ))}
      {children}
    </Breadcrumbs.Root>
  );
}
