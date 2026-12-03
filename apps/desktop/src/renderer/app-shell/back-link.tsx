import ArrowLeft01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowLeft01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Nav } from "@jaquelene/ui/nav";
import { Link } from "@tanstack/react-router";
import { returnPage } from "#renderer/app-shell/return-page.ts";
import { useStore } from "#renderer/store.ts";

export const back = { label: "Back", icon: ArrowLeft01Icon } as const;

export function useReturnHref() {
  return useStore(returnPage);
}

export function BackLink() {
  const href = useReturnHref();

  return (
    <Nav.Item render={<Link to="." href={href} />}>
      <HugeiconsIcon icon={back.icon} />
      {back.label}
    </Nav.Item>
  );
}
