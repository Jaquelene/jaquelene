import Analytics01Icon from "@hugeicons-pro/core-stroke-rounded/Analytics01Icon";
import BookSearchIcon from "@hugeicons-pro/core-stroke-rounded/BookSearchIcon";
import CompassIcon from "@hugeicons-pro/core-stroke-rounded/CompassIcon";
import DashboardSpeed02Icon from "@hugeicons-pro/core-stroke-rounded/DashboardSpeed02Icon";
import FoldVerticalIcon from "@hugeicons-pro/core-stroke-rounded/FoldVerticalIcon";
import HardDriveIcon from "@hugeicons-pro/core-stroke-rounded/HardDriveIcon";
import Navigation03Icon from "@hugeicons-pro/core-stroke-rounded/Navigation03Icon";
import PaintBoardIcon from "@hugeicons-pro/core-stroke-rounded/PaintBoardIcon";
import Plug01Icon from "@hugeicons-pro/core-stroke-rounded/Plug01Icon";
import RefreshDotIcon from "@hugeicons-pro/core-stroke-rounded/RefreshDotIcon";

export const settingsSections = [
  {
    label: "General",
    pages: [
      { to: "/settings/appearance", label: "Appearance", icon: PaintBoardIcon },
      { to: "/settings/disk", label: "Disk", icon: HardDriveIcon },
      { to: "/settings/statistics", label: "Statistics", icon: Analytics01Icon },
      { to: "/settings/updates", label: "Updates", icon: RefreshDotIcon },
    ],
  },
  {
    label: "AI",
    pages: [
      { to: "/settings/providers", label: "Providers", icon: Plug01Icon },
      { to: "/settings/campaigns", label: "Campaigns", icon: CompassIcon },
      { to: "/settings/agent", label: "Agent", icon: Navigation03Icon },
      { to: "/settings/compaction", label: "Compaction", icon: FoldVerticalIcon },
      { to: "/settings/recall", label: "Recall", icon: BookSearchIcon },
      { to: "/settings/usage", label: "Usage", icon: DashboardSpeed02Icon },
    ],
  },
] as const;
