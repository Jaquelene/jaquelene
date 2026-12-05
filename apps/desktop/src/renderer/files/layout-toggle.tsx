import GridViewIcon from "@hugeicons-pro/core-stroke-rounded/GridViewIcon";
import LeftToRightListBulletIcon from "@hugeicons-pro/core-stroke-rounded/LeftToRightListBulletIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { TooltipButton } from "@jaquelene/ui/tooltip-button";
import { filesLayout } from "#renderer/files/files-view.ts";
import { usePreference } from "#renderer/preferences/preference.ts";

export function LayoutToggle() {
  const [layout, setLayout] = usePreference(filesLayout);
  const isGrid = layout === "grid";

  return (
    <TooltipButton
      label={isGrid ? "Show as list" : "Show as grid"}
      onClick={() => setLayout(isGrid ? "list" : "grid")}
    >
      <HugeiconsIcon icon={isGrid ? LeftToRightListBulletIcon : GridViewIcon} />
    </TooltipButton>
  );
}
