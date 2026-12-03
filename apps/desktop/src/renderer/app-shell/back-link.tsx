import ArrowLeft01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowLeft01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { escapeShortcut, shortcutAria } from "@jaquelene/ui/keyboard";
import { Nav } from "@jaquelene/ui/nav";
import { Link, useNavigate } from "@tanstack/react-router";
import { type SectionId, sectionPages } from "#renderer/app-shell/section-pages.ts";
import { useStore } from "#renderer/store.ts";
import { useShortcut } from "#renderer/use-shortcut.ts";

const mainSectionId: SectionId = "/_main";

function getReturnHref(pages: Record<string, string>) {
  return pages[mainSectionId] ?? "/";
}

export function BackLink() {
  const navigate = useNavigate();
  const href = getReturnHref(useStore(sectionPages));

  useShortcut(escapeShortcut, () => {
    void navigate({ to: ".", href: getReturnHref(sectionPages.get()) });
  });

  return (
    <Nav.Item aria-keyshortcuts={shortcutAria(escapeShortcut)} render={<Link to="." href={href} />}>
      <HugeiconsIcon icon={ArrowLeft01Icon} />
      Back
    </Nav.Item>
  );
}
