import BubbleChatIcon from "@hugeicons-pro/core-stroke-rounded/BubbleChatIcon";
import DashboardSpeed02Icon from "@hugeicons-pro/core-stroke-rounded/DashboardSpeed02Icon";
import HardDriveIcon from "@hugeicons-pro/core-stroke-rounded/HardDriveIcon";
import PaintBoardIcon from "@hugeicons-pro/core-stroke-rounded/PaintBoardIcon";
import Plug01Icon from "@hugeicons-pro/core-stroke-rounded/Plug01Icon";
import RefreshDotIcon from "@hugeicons-pro/core-stroke-rounded/RefreshDotIcon";

export const settingsSections = [
  {
    label: "General",
    pages: [
      { to: "/settings/appearance", label: "Appearance", icon: PaintBoardIcon },
      { to: "/settings/disk", label: "Disk", icon: HardDriveIcon },
      { to: "/settings/updates", label: "Updates", icon: RefreshDotIcon },
    ],
  },
  {
    label: "AI",
    pages: [
      { to: "/settings/providers", label: "Providers", icon: Plug01Icon },
      { to: "/settings/chat", label: "Chat", icon: BubbleChatIcon },
      { to: "/settings/usage", label: "Usage", icon: DashboardSpeed02Icon },
    ],
  },
] as const;
