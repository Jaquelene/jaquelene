import { HugeiconsIcon } from "@hugeicons/react";
import { Nav } from "@jaquelene/ui/nav";
import { Link } from "@tanstack/react-router";
import { useReturnShortcut } from "#renderer/app-shell/use-return-shortcut.ts";
import { settingsSections } from "#renderer/settings/settings-sections.ts";

export function SettingsSidebar() {
  useReturnShortcut();

  return (
    <Nav.Root aria-label="Settings">
      {settingsSections.map((section) => (
        <Nav.Group key={section.label}>
          <Nav.GroupLabel>{section.label}</Nav.GroupLabel>
          {section.pages.map(({ to, label, icon }) => (
            <Nav.Item key={to} render={<Link to={to} />}>
              <HugeiconsIcon icon={icon} />
              {label}
            </Nav.Item>
          ))}
        </Nav.Group>
      ))}
    </Nav.Root>
  );
}
