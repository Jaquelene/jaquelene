import Add01Icon from "@hugeicons-pro/core-stroke-rounded/Add01Icon";
import ArrowDown01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowDown01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Button } from "@jaquelene/ui/button";
import { Kbd } from "@jaquelene/ui/kbd";
import { Menu } from "@jaquelene/ui/menu";
import type { AddAction } from "#renderer/files/add-actions.tsx";

export function AddMenu({ actions }: { actions: readonly AddAction[] }) {
  const [first, ...rest] = actions;
  if (!first) return null;
  if (rest.length === 0) {
    return (
      <Button type="button" onClick={first.run}>
        <HugeiconsIcon icon={first.icon} />
        {first.label}
      </Button>
    );
  }

  return (
    <Menu.Root>
      <Menu.Trigger render={<Button type="button" />}>
        <HugeiconsIcon icon={Add01Icon} />
        Add
        <HugeiconsIcon icon={ArrowDown01Icon} />
      </Menu.Trigger>
      <Menu.Content align="end">
        {actions.map(({ id, label, icon, shortcut, run }) => (
          <Menu.Item key={id} onClick={run}>
            <HugeiconsIcon icon={icon} />
            {label}
            {shortcut && <Kbd shortcut={shortcut} className="ml-auto" />}
          </Menu.Item>
        ))}
      </Menu.Content>
    </Menu.Root>
  );
}
