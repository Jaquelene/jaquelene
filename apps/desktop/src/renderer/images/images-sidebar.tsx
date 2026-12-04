import FolderOpenIcon from "@hugeicons-pro/core-stroke-rounded/FolderOpenIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Nav } from "@jaquelene/ui/nav";
import { BackLink } from "#renderer/app-shell/back-link.tsx";
import { importImages } from "#renderer/assets/assets.ts";
import { useRevealImages } from "#renderer/images/image-reveal.ts";

export function ImagesSidebar() {
  const revealImages = useRevealImages();

  return (
    <Nav.Root aria-label="Images">
      <BackLink />
      <Nav.Item
        render={<button type="button" />}
        onClick={() => void importImages().then(revealImages)}
      >
        <HugeiconsIcon icon={FolderOpenIcon} />
        Import images…
      </Nav.Item>
    </Nav.Root>
  );
}
