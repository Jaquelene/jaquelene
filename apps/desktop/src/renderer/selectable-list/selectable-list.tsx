import { ContextMenu } from "@jaquelene/ui/context-menu";
import { Menu } from "@jaquelene/ui/menu";
import { Nav } from "@jaquelene/ui/nav";
import { type KeyboardEvent, type ReactElement, useState } from "react";
import { DeleteMenuItem } from "#renderer/selectable-list/delete-menu-item.tsx";
import type { DeletePrompt } from "#renderer/selectable-list/delete-prompt.ts";
import type { ListItem } from "#renderer/selectable-list/list-item.ts";
import { findItemId, SelectableRow } from "#renderer/selectable-list/selectable-row.tsx";
import { useSelection } from "#renderer/selectable-list/use-selection.ts";

interface MenuTarget {
  id: string;
  items: readonly ListItem[];
}

interface Props {
  label: string;
  showsLabel?: boolean;
  items: readonly ListItem[];
  openId: string | undefined;
  renderLink: (id: string) => ReactElement;
  deletePrompt: DeletePrompt;
}

export function SelectableList({
  label,
  showsLabel = false,
  items,
  openId,
  renderLink,
  deletePrompt,
}: Props) {
  const selection = useSelection(items, openId);
  const [menu] = useState(() => Menu.createHandle());
  const [menuTarget, setMenuTarget] = useState<MenuTarget>();
  const [menuOpen, setMenuOpen] = useState(false);

  function getSelectedItems() {
    const { ids } = selection.get();
    return items.filter(({ id }) => ids.has(id));
  }

  function getMenuTarget(element: EventTarget | undefined): MenuTarget | undefined {
    const id = findItemId(element);
    if (id === undefined) return undefined;
    return {
      id,
      items: selection.get().ids.has(id)
        ? getSelectedItems()
        : items.filter((item) => item.id === id),
    };
  }

  function handleKeyDown(event: KeyboardEvent) {
    const isCommand = event.metaKey && !event.ctrlKey && !event.altKey && !event.shiftKey;
    const hasSelection = selection.get().ids.size > 0;

    if (isCommand && event.key.toLowerCase() === "a") {
      selection.selectAll();
    } else if (isCommand && event.key === "Backspace" && hasSelection) {
      deletePrompt.open(getSelectedItems());
    } else if (event.key === "Escape" && hasSelection) {
      selection.clear();
    } else {
      return;
    }

    event.preventDefault();
    event.stopPropagation();
  }

  const menuItems = menuTarget && <DeleteMenuItem prompt={deletePrompt} items={menuTarget.items} />;

  return (
    <>
      {items.length > 0 && (
        <ContextMenu.Root onOpenChange={setMenuOpen}>
          <ContextMenu.Trigger
            render={<Nav.Group aria-label={label} />}
            onKeyDown={handleKeyDown}
            onContextMenu={(event) => {
              const target = getMenuTarget(event.target);
              if (target) setMenuTarget(target);
              else event.preventBaseUIHandler();
            }}
          >
            {showsLabel && <Nav.GroupLabel>{label}</Nav.GroupLabel>}
            {items.map(({ id, name }) => (
              <SelectableRow
                key={id}
                id={id}
                name={name}
                selection={selection}
                isOpen={id === openId}
                menu={menu}
                menuOpen={menuOpen && menuTarget?.id === id}
                renderLink={renderLink}
              />
            ))}
          </ContextMenu.Trigger>
          <ContextMenu.Content>{menuItems}</ContextMenu.Content>
        </ContextMenu.Root>
      )}
      <Menu.Root
        handle={menu}
        onOpenChange={(open, { trigger }) => {
          if (open) setMenuTarget(getMenuTarget(trigger));
          setMenuOpen(open);
        }}
      >
        <Menu.Content>{menuItems}</Menu.Content>
      </Menu.Root>
    </>
  );
}
