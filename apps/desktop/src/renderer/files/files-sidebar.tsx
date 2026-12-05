import AiImageIcon from "@hugeicons-pro/core-stroke-rounded/AiImageIcon";
import FolderOpenIcon from "@hugeicons-pro/core-stroke-rounded/FolderOpenIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Nav } from "@jaquelene/ui/nav";
import { useReturnShortcut } from "#renderer/app-shell/use-return-shortcut.ts";
import { generateImageFile, useImportFiles } from "#renderer/files/files-view.ts";

export function FilesSidebar() {
  useReturnShortcut();
  const importFiles = useImportFiles();

  return (
    <Nav.Root aria-label="Files">
      <Nav.Item render={<button type="button" />} onClick={importFiles}>
        <HugeiconsIcon icon={FolderOpenIcon} />
        Import files…
      </Nav.Item>
      <Nav.Item render={<button type="button" />} onClick={generateImageFile}>
        <HugeiconsIcon icon={AiImageIcon} />
        Generate image…
      </Nav.Item>
    </Nav.Root>
  );
}
