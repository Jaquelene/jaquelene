import ArrowLeft01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowLeft01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Nav } from "@jaquelene/ui/nav";
import { Link } from "@tanstack/react-router";

export const backToApp = { to: "/", label: "Back to app", icon: ArrowLeft01Icon } as const;

export function BackToApp() {
  return (
    <Nav.Item render={<Link to={backToApp.to} activeOptions={{ exact: true }} />}>
      <HugeiconsIcon icon={backToApp.icon} />
      {backToApp.label}
    </Nav.Item>
  );
}
