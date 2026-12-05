import { Nav } from "@jaquelene/ui/nav";
import { Shell } from "@jaquelene/ui/shell";
import { Link } from "@tanstack/react-router";
import { useReturnShortcut } from "#renderer/app-shell/use-return-shortcut.ts";
import { SettingsPageIcon } from "#renderer/settings/settings-page-icon.tsx";
import { settingsSections } from "#renderer/settings/settings-sections.ts";

export function SettingsSidebar() {
  useReturnShortcut();

  return (
    <>
      <Shell.SidebarHeader title="Settings" />
      <Nav.Root aria-label="Settings">
        {settingsSections.map((section) => (
          <Nav.Group key={section.label}>
            <Nav.GroupLabel>{section.label}</Nav.GroupLabel>
            {section.pages.map((page) => (
              <Nav.Item key={page.to} render={<Link to={page.to} />}>
                <SettingsPageIcon page={page} />
                {page.label}
              </Nav.Item>
            ))}
          </Nav.Group>
        ))}
      </Nav.Root>
    </>
  );
}
