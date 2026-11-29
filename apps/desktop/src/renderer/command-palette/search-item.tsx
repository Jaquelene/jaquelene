import Search01Icon from "@hugeicons-pro/core-stroke-rounded/Search01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Nav } from "@jaquelene/ui/nav";
import { isCommandPaletteOpen } from "#renderer/command-palette/is-open.ts";

export function SearchItem() {
  return (
    <Nav.Item
      render={<button type="button" aria-keyshortcuts="Meta+K" />}
      onClick={() => isCommandPaletteOpen.set(true)}
    >
      <HugeiconsIcon icon={Search01Icon} />
      Search
      <span aria-hidden className="ml-auto">
        ⌘K
      </span>
    </Nav.Item>
  );
}
