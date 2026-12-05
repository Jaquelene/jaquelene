import { HugeiconsIcon } from "@hugeicons/react";
import { BrandLogo } from "#renderer/brands/brand-logo.tsx";
import type { settingsSections } from "#renderer/settings/settings-sections.ts";

type SettingsPage = (typeof settingsSections)[number]["pages"][number];

export function SettingsPageIcon({ page }: { page: SettingsPage }) {
  return "brand" in page ? <BrandLogo brand={page.brand} /> : <HugeiconsIcon icon={page.icon} />;
}
