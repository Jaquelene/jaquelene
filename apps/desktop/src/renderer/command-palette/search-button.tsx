import Search01Icon from "@hugeicons-pro/core-stroke-rounded/Search01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { TooltipButton } from "@jaquelene/ui/tooltip-button";
import { isCommandPaletteOpen } from "#renderer/command-palette/is-open.ts";

export function SearchButton() {
  return (
    <TooltipButton
      label="Search"
      shortcut="⌘K"
      side="bottom"
      aria-keyshortcuts="Meta+K"
      onClick={() => isCommandPaletteOpen.set(true)}
    >
      <HugeiconsIcon icon={Search01Icon} />
    </TooltipButton>
  );
}
