import FolderOpenIcon from "@hugeicons-pro/core-stroke-rounded/FolderOpenIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Nav } from "@jaquelene/ui/nav";
import { BackLink } from "#renderer/app-shell/back-link.tsx";
import { useImportImages } from "#renderer/images/image-reveal.ts";

export function ImagesSidebar() {
  const importImages = useImportImages();

  return (
    <Nav.Root aria-label="Images">
      <BackLink />
      <Nav.Item render={<button type="button" />} onClick={importImages}>
        <HugeiconsIcon icon={FolderOpenIcon} />
        Import images…
      </Nav.Item>
    </Nav.Root>
  );
}
