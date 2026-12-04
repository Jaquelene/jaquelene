import FolderOpenIcon from "@hugeicons-pro/core-stroke-rounded/FolderOpenIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Nav } from "@jaquelene/ui/nav";
import { useReturnShortcut } from "#renderer/app-shell/use-return-shortcut.ts";
import { useImportImages } from "#renderer/images/image-reveal.ts";

export function ImagesSidebar() {
  useReturnShortcut();
  const importImages = useImportImages();

  return (
    <Nav.Root aria-label="Images">
      <Nav.Item render={<button type="button" />} onClick={importImages}>
        <HugeiconsIcon icon={FolderOpenIcon} />
        Import images…
      </Nav.Item>
    </Nav.Root>
  );
}
