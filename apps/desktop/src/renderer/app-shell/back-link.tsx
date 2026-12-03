import ArrowLeft01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowLeft01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Nav } from "@jaquelene/ui/nav";
import { Link, type LinkComponentProps, rootRouteId } from "@tanstack/react-router";
import { sectionPages } from "#renderer/app-shell/section-pages.ts";
import { useStore } from "#renderer/store.ts";

export const back = { label: "Back", icon: ArrowLeft01Icon } as const;

export function ReturnLink(props: Omit<LinkComponentProps, "to" | "href">) {
  const href = useStore(sectionPages)[rootRouteId] ?? "/";
  return <Link {...props} to="." href={href} />;
}

export function BackLink() {
  return (
    <Nav.Item render={<ReturnLink />}>
      <HugeiconsIcon icon={back.icon} />
      {back.label}
    </Nav.Item>
  );
}
