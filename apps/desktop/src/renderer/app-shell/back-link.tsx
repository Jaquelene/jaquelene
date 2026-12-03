import ArrowLeft01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowLeft01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Nav } from "@jaquelene/ui/nav";
import { Link, type LinkComponentProps, rootRouteId, useNavigate } from "@tanstack/react-router";
import { sectionPages } from "#renderer/app-shell/section-pages.ts";
import { useStore } from "#renderer/store.ts";
import { isShortcutKeyDown, useWindowKeyDown } from "#renderer/use-window-key-down.ts";

export const back = {
  label: "Back",
  icon: ArrowLeft01Icon,
  shortcut: { key: "Escape", label: "Esc" },
} as const;

function getReturnHref(pages: Record<string, string>) {
  return pages[rootRouteId] ?? "/";
}

export function ReturnLink(props: Omit<LinkComponentProps, "to" | "href">) {
  return <Link {...props} to="." href={getReturnHref(useStore(sectionPages))} />;
}

export function BackLink() {
  const navigate = useNavigate();

  useWindowKeyDown((event) => {
    if (event.key !== back.shortcut.key || !isShortcutKeyDown(event)) return;
    void navigate({ to: ".", href: getReturnHref(sectionPages.get()) });
  });

  return (
    <Nav.Item aria-keyshortcuts={back.shortcut.key} render={<ReturnLink />}>
      <HugeiconsIcon icon={back.icon} />
      {back.label}
    </Nav.Item>
  );
}
