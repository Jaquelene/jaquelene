import ArrowLeft01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowLeft01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { escapeShortcut, shortcutAria } from "@jaquelene/ui/keyboard";
import { Nav } from "@jaquelene/ui/nav";
import {
  Link,
  type LinkComponentProps,
  type RegisteredRouter,
  type RouteIds,
  useNavigate,
} from "@tanstack/react-router";
import { sectionPages } from "#renderer/app-shell/section-pages.ts";
import { useStore } from "#renderer/store.ts";
import { useShortcut } from "#renderer/use-shortcut.ts";

const mainSectionId: RouteIds<RegisteredRouter["routeTree"]> = "/_main";

export const back = {
  label: "Back",
  icon: ArrowLeft01Icon,
  shortcut: escapeShortcut,
} as const;

function getReturnHref(pages: Record<string, string>) {
  return pages[mainSectionId] ?? "/";
}

export function ReturnLink(props: Omit<LinkComponentProps, "to" | "href">) {
  return <Link {...props} to="." href={getReturnHref(useStore(sectionPages))} />;
}

export function BackLink() {
  const navigate = useNavigate();

  useShortcut(back.shortcut, () => {
    void navigate({ to: ".", href: getReturnHref(sectionPages.get()) });
  });

  return (
    <Nav.Item aria-keyshortcuts={shortcutAria(back.shortcut)} render={<ReturnLink />}>
      <HugeiconsIcon icon={back.icon} />
      {back.label}
    </Nav.Item>
  );
}
