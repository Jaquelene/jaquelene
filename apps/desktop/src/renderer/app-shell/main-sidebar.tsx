import Add01Icon from "@hugeicons-pro/core-stroke-rounded/Add01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Nav } from "@jaquelene/ui/nav";
import { Link } from "@tanstack/react-router";
import { useRef } from "react";
import { CampaignList } from "#renderer/campaigns/campaign-list.tsx";
import { SearchItem } from "#renderer/command-palette/search-item.tsx";

export function MainSidebar() {
  const newCampaign = useRef<HTMLAnchorElement>(null);

  return (
    <Nav.Root aria-label="Main">
      <Nav.Item render={<Link ref={newCampaign} to="/campaigns/new" />}>
        <HugeiconsIcon icon={Add01Icon} />
        New campaign
      </Nav.Item>
      <SearchItem />
      <CampaignList focusWhenEmpty={newCampaign} />
    </Nav.Root>
  );
}
