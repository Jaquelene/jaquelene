import ArrowLeft01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowLeft01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { escapeShortcut, shortcutAria } from "@jaquelene/ui/keyboard";
import { Nav } from "@jaquelene/ui/nav";
import { Link, useNavigate } from "@tanstack/react-router";
import { PageName } from "#renderer/app-shell/page-name.tsx";
import { getReturnHref, sectionPages } from "#renderer/app-shell/section-pages.ts";
import { useStore } from "#renderer/store.ts";
import { useShortcut } from "#renderer/use-shortcut.ts";

export function BackLink() {
  const navigate = useNavigate();
  const href = getReturnHref(useStore(sectionPages));

  useShortcut(escapeShortcut, () => {
    void navigate({ href });
  });

  return (
    <Nav.Item aria-keyshortcuts={shortcutAria(escapeShortcut)} render={<Link to="." href={href} />}>
      <HugeiconsIcon icon={ArrowLeft01Icon} />
      <span className="truncate">
        <PageName href={href}>{(name) => (name ? `Back to ${name}` : "Back")}</PageName>
      </span>
    </Nav.Item>
  );
}
