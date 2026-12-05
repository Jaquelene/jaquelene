import FolderOpenIcon from "@hugeicons-pro/core-stroke-rounded/FolderOpenIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Nav } from "@jaquelene/ui/nav";
import { useReturnShortcut } from "#renderer/app-shell/use-return-shortcut.ts";
import { useImportFiles } from "#renderer/files/file-reveal.ts";

export function FilesSidebar() {
  useReturnShortcut();
  const importFiles = useImportFiles();

  return (
    <Nav.Root aria-label="Files">
      <Nav.Item render={<button type="button" />} onClick={importFiles}>
        <HugeiconsIcon icon={FolderOpenIcon} />
        Import files…
      </Nav.Item>
    </Nav.Root>
  );
}
