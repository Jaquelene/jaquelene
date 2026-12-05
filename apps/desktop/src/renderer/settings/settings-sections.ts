import Analytics01Icon from "@hugeicons-pro/core-stroke-rounded/Analytics01Icon";
import DashboardSpeed02Icon from "@hugeicons-pro/core-stroke-rounded/DashboardSpeed02Icon";
import FoldVerticalIcon from "@hugeicons-pro/core-stroke-rounded/FoldVerticalIcon";
import HardDriveIcon from "@hugeicons-pro/core-stroke-rounded/HardDriveIcon";
import PaintBoardIcon from "@hugeicons-pro/core-stroke-rounded/PaintBoardIcon";
import Plug01Icon from "@hugeicons-pro/core-stroke-rounded/Plug01Icon";
import RefreshDotIcon from "@hugeicons-pro/core-stroke-rounded/RefreshDotIcon";
import SquareLock02Icon from "@hugeicons-pro/core-stroke-rounded/SquareLock02Icon";
import TextFontIcon from "@hugeicons-pro/core-stroke-rounded/TextFontIcon";
import UserCircleIcon from "@hugeicons-pro/core-stroke-rounded/UserCircleIcon";

export const settingsSections = [
  {
    label: "Jaquelene",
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
      { to: "/settings/usage", label: "Usage", icon: DashboardSpeed02Icon },
    ],
  },
  {
    label: "Campaigns",
    pages: [
      { to: "/settings/campaigns/display", label: "Display", icon: TextFontIcon },
      { to: "/settings/campaigns/context", label: "Context", icon: FoldVerticalIcon },
    ],
  },
  {
    label: "Assistant",
    pages: [
      { to: "/settings/assistant/access", label: "Access", icon: SquareLock02Icon },
      { to: "/settings/assistant/display", label: "Display", icon: TextFontIcon },
      { to: "/settings/assistant/accounts", label: "Accounts", icon: UserCircleIcon },
      { to: "/settings/assistant/context", label: "Context", icon: FoldVerticalIcon },
    ],
  },
] as const;
