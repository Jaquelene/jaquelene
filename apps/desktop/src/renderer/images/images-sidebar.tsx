import FolderOpenIcon from "@hugeicons-pro/core-stroke-rounded/FolderOpenIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Nav } from "@jaquelene/ui/nav";
import { Link } from "@tanstack/react-router";
import { BackLink } from "#renderer/app-shell/back-link.tsx";
import { assets, assetUsage, importImages } from "#renderer/assets/assets.ts";
import { filterImages, imageFilters } from "#renderer/images/image-filters.ts";
import { useRevealImages } from "#renderer/images/image-reveal.ts";
import { useStore } from "#renderer/store.ts";

export function ImagesSidebar() {
  const images = useStore(assets) ?? [];
  const usage = useStore(assetUsage);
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
      <Nav.Group>
        <Nav.GroupLabel>Show</Nav.GroupLabel>
        {imageFilters.map((filter) => (
          <Nav.Item
            key={filter.label}
            render={<Link to="/images" search={{ show: filter.show }} />}
          >
            <HugeiconsIcon icon={filter.icon} />
            {filter.label}
            {usage && (
              <span className="ml-auto text-muted tabular-nums">
                {filterImages(images, usage, filter).length}
              </span>
            )}
          </Nav.Item>
        ))}
      </Nav.Group>
    </Nav.Root>
  );
}
