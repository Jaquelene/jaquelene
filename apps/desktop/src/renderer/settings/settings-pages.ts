import BubbleChatIcon from "@hugeicons-pro/core-stroke-rounded/BubbleChatIcon";
import DashboardSpeed02Icon from "@hugeicons-pro/core-stroke-rounded/DashboardSpeed02Icon";
import HardDriveIcon from "@hugeicons-pro/core-stroke-rounded/HardDriveIcon";
import PaintBoardIcon from "@hugeicons-pro/core-stroke-rounded/PaintBoardIcon";
import Plug01Icon from "@hugeicons-pro/core-stroke-rounded/Plug01Icon";
import RefreshDotIcon from "@hugeicons-pro/core-stroke-rounded/RefreshDotIcon";
import type { IconSvgElement } from "@hugeicons/react";
import type { ComponentType } from "react";
import { ChatSettings } from "#renderer/chats/settings.tsx";
import { DiskSettings } from "#renderer/disk/settings.tsx";
import { openRouter } from "#renderer/providers/openrouter/openrouter.ts";
import { providers } from "#renderer/providers/providers.ts";
import { ProviderSettings } from "#renderer/providers/settings.tsx";
import { AppearanceSettings } from "#renderer/settings/appearance-settings.tsx";
import { UpdaterSettings } from "#renderer/updater/settings.tsx";
import { updater } from "#renderer/updater/updater.ts";
import { UsageSettings } from "#renderer/usage/settings.tsx";
import { usageByRange, usageRange } from "#renderer/usage/usage.ts";

interface SettingsPage {
  label: string;
  icon: IconSvgElement;
  component: ComponentType;
  load?: () => Promise<unknown>;
}

const pages = {
  appearance: {
    label: "Appearance",
    icon: PaintBoardIcon,
    component: AppearanceSettings,
    load: providers.load,
  },
  disk: { label: "Disk", icon: HardDriveIcon, component: DiskSettings },
  updates: {
    label: "Updates",
    icon: RefreshDotIcon,
    component: UpdaterSettings,
    load: updater.load,
  },
  providers: {
    label: "Providers",
    icon: Plug01Icon,
    component: ProviderSettings,
    load: openRouter.load,
  },
  chat: { label: "Chat", icon: BubbleChatIcon, component: ChatSettings },
  usage: {
    label: "Usage",
    icon: DashboardSpeed02Icon,
    component: UsageSettings,
    load: () => Promise.all([usageByRange[usageRange.get()].load(), providers.load()]),
  },
} satisfies Record<string, SettingsPage>;

export type SettingsPageId = keyof typeof pages;

export const settingsPages: Record<SettingsPageId, SettingsPage> = pages;

export const settingsSections: readonly { label: string; pages: readonly SettingsPageId[] }[] = [
  { label: "General", pages: ["appearance", "disk", "updates"] },
  { label: "AI", pages: ["providers", "chat", "usage"] },
];
