import GridViewIcon from "@hugeicons-pro/core-stroke-rounded/GridViewIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Nav } from "@jaquelene/ui/nav";
import { Link } from "@tanstack/react-router";
import { useRef } from "react";
import { CampaignList } from "#renderer/campaigns/campaign-list.tsx";

export function MainSidebar() {
  const browseScenarios = useRef<HTMLAnchorElement>(null);

  return (
    <Nav.Root aria-label="Campaigns">
      <Nav.Item render={<Link ref={browseScenarios} to="/" />}>
        <HugeiconsIcon icon={GridViewIcon} />
        Browse scenarios
      </Nav.Item>
      <CampaignList focusWhenEmpty={browseScenarios} />
    </Nav.Root>
  );
}
