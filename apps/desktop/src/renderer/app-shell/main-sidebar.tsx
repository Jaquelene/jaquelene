import Analytics01Icon from "@hugeicons-pro/core-stroke-rounded/Analytics01Icon";
import Home01Icon from "@hugeicons-pro/core-stroke-rounded/Home01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Nav } from "@jaquelene/ui/nav";
import { Link } from "@tanstack/react-router";
import { useRef } from "react";
import { CampaignList } from "#renderer/campaigns/campaign-list.tsx";

export function MainSidebar() {
  const home = useRef<HTMLAnchorElement>(null);

  return (
    <Nav.Root aria-label="Main">
      <Nav.Item render={<Link ref={home} to="/" activeOptions={{ exact: true }} />}>
        <HugeiconsIcon icon={Home01Icon} />
        Home
      </Nav.Item>
      <Nav.Item render={<Link to="/statistics" />}>
        <HugeiconsIcon icon={Analytics01Icon} />
        Statistics
      </Nav.Item>
      <CampaignList focusWhenEmpty={home} />
    </Nav.Root>
  );
}
