import Home01Icon from "@hugeicons-pro/core-stroke-rounded/Home01Icon";
import Settings01Icon from "@hugeicons-pro/core-stroke-rounded/Settings01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Nav } from "@jaquelene/ui/nav";
import { Shell } from "@jaquelene/ui/shell";
import { Link } from "@tanstack/react-router";

export function MainSidebar() {
  return (
    <>
      <Shell.SidebarContent>
        <Nav.Root aria-label="Main">
          <Nav.Item render={<Link to="/" activeOptions={{ exact: true }} />}>
            <HugeiconsIcon icon={Home01Icon} />
            Home
          </Nav.Item>
        </Nav.Root>
      </Shell.SidebarContent>
      <Shell.SidebarFooter>
        <Nav.Root aria-label="App">
          <Nav.IconItem aria-label="Settings" title="Settings" render={<Link to="/settings" />}>
            <HugeiconsIcon icon={Settings01Icon} />
          </Nav.IconItem>
        </Nav.Root>
      </Shell.SidebarFooter>
    </>
  );
}
