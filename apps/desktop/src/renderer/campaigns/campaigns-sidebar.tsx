import Add01Icon from "@hugeicons-pro/core-stroke-rounded/Add01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Nav } from "@jaquelene/ui/nav";
import { Link } from "@tanstack/react-router";
import { useRef } from "react";
import { CampaignList } from "#renderer/campaigns/campaign-list.tsx";

export function CampaignsSidebar() {
  const newCampaign = useRef<HTMLAnchorElement>(null);

  return (
    <Nav.Root aria-label="Campaigns">
      <Nav.Item render={<Link ref={newCampaign} to="/campaigns/new" />}>
        <HugeiconsIcon icon={Add01Icon} />
        New campaign
      </Nav.Item>
      <CampaignList focusWhenEmpty={newCampaign} />
    </Nav.Root>
  );
}
