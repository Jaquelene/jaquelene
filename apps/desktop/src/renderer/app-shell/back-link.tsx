import ArrowLeft01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowLeft01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Nav } from "@jaquelene/ui/nav";
import { Link, type LinkComponentProps } from "@tanstack/react-router";
import { returnPage } from "#renderer/app-shell/return-page.ts";
import { useStore } from "#renderer/store.ts";

export const back = { label: "Back", icon: ArrowLeft01Icon } as const;

export function ReturnLink(props: Omit<LinkComponentProps, "to" | "href">) {
  return <Link {...props} to="." href={useStore(returnPage)} />;
}

export function BackLink() {
  return (
    <Nav.Item render={<ReturnLink />}>
      <HugeiconsIcon icon={back.icon} />
      {back.label}
    </Nav.Item>
  );
}
