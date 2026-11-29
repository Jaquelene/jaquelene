import ArrowLeft01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowLeft01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Nav } from "@jaquelene/ui/nav";
import { Link } from "@tanstack/react-router";

export function BackToApp() {
  return (
    <Nav.Item render={<Link to="/" activeOptions={{ exact: true }} />}>
      <HugeiconsIcon icon={ArrowLeft01Icon} />
      Back to app
    </Nav.Item>
  );
}
