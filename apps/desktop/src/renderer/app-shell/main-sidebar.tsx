import Home01Icon from "@hugeicons-pro/core-stroke-rounded/Home01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Nav } from "@jaquelene/ui/nav";
import { Link } from "@tanstack/react-router";

export function MainSidebar() {
  return (
    <Nav.Root aria-label="Main">
      <Nav.Item render={<Link to="/" activeOptions={{ exact: true }} />}>
        <HugeiconsIcon icon={Home01Icon} />
        Home
      </Nav.Item>
    </Nav.Root>
  );
}
