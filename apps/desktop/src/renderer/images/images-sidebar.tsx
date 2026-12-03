import FolderOpenIcon from "@hugeicons-pro/core-stroke-rounded/FolderOpenIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Nav } from "@jaquelene/ui/nav";
import { Link } from "@tanstack/react-router";
import { BackLink } from "#renderer/app-shell/back-link.tsx";
import { assets, assetUsage, importImages } from "#renderer/assets/assets.ts";
import { imageFilters, usageOf } from "#renderer/images/image-filters.ts";
import { useStore } from "#renderer/store.ts";

export function ImagesSidebar() {
  const images = useStore(assets) ?? [];
  const usage = useStore(assetUsage);

  return (
    <Nav.Root aria-label="Images">
      <BackLink />
      <Nav.Item render={<button type="button" />} onClick={() => void importImages()}>
        <HugeiconsIcon icon={FolderOpenIcon} />
        Import images…
      </Nav.Item>
      <Nav.Group>
        <Nav.GroupLabel>Show</Nav.GroupLabel>
        {imageFilters.map(({ show, label, icon, matches }) => (
          <Nav.Item key={label} render={<Link to="/images" search={{ show }} />}>
            <HugeiconsIcon icon={icon} />
            {label}
            {usage && (
              <span className="ml-auto text-muted tabular-nums">
                {images.filter(({ id }) => matches(usageOf(usage, id))).length}
              </span>
            )}
          </Nav.Item>
        ))}
      </Nav.Group>
    </Nav.Root>
  );
}
