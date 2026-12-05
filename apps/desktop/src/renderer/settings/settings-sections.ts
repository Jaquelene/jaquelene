import AiImageIcon from "@hugeicons-pro/core-stroke-rounded/AiImageIcon";
import Analytics01Icon from "@hugeicons-pro/core-stroke-rounded/Analytics01Icon";
import FoldVerticalIcon from "@hugeicons-pro/core-stroke-rounded/FoldVerticalIcon";
import HardDriveIcon from "@hugeicons-pro/core-stroke-rounded/HardDriveIcon";
import PaintBoardIcon from "@hugeicons-pro/core-stroke-rounded/PaintBoardIcon";
import RefreshDotIcon from "@hugeicons-pro/core-stroke-rounded/RefreshDotIcon";
import SquareLock02Icon from "@hugeicons-pro/core-stroke-rounded/SquareLock02Icon";
import TextFontIcon from "@hugeicons-pro/core-stroke-rounded/TextFontIcon";
import { providerBrand, ProviderId, providerNames } from "#bridge/providers.ts";
import { providerSettingsPath } from "#renderer/providers/providers.ts";

export const settingsSections = [
  {
    label: "Jaquelene",
    pages: [
      { to: "/settings/appearance", label: "Appearance", icon: PaintBoardIcon },
      { to: "/settings/disk", label: "Disk", icon: HardDriveIcon },
      { to: "/settings/image-generation", label: "Image generation", icon: AiImageIcon },
      { to: "/settings/statistics", label: "Statistics", icon: Analytics01Icon },
      { to: "/settings/updates", label: "Updates", icon: RefreshDotIcon },
    ],
  },
  {
    label: "Providers",
    pages: ProviderId.literals.map((id) => ({
      to: providerSettingsPath(id),
      label: providerNames[id],
      brand: providerBrand(id),
    })),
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
    ],
  },
] as const;
