import { ContextMenu } from "@jaquelene/ui/context-menu";
import { isCommandKey } from "@jaquelene/ui/keyboard";
import { Menu } from "@jaquelene/ui/menu";
import { Nav } from "@jaquelene/ui/nav";
import { type LinkProps, useNavigate } from "@tanstack/react-router";
import {
  Fragment,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
  useEffect,
  useState,
} from "react";
import { CommandMenuItems, findCommand, type ItemCommand } from "#renderer/items/item-command.tsx";
import type { ItemView, ListItem } from "#renderer/items/list-item.ts";
import { findItemId, findItemLink, SelectableRow } from "#renderer/items/selectable-row.tsx";
import { useListFocus } from "#renderer/items/use-list-focus.ts";
import { useSelection } from "#renderer/items/use-selection.ts";

interface MenuTarget<Item extends ListItem> {
  id: string;
  items: readonly Item[];
}

interface Props<Item extends ListItem> {
  label: string;
  showsLabel?: boolean;
  items: readonly Item[];
  openId: string | undefined;
  getLink: (id: string) => LinkProps;
  commands: readonly ItemCommand<Item>[];
  focusWhenEmpty: RefObject<HTMLElement | null>;
  renderItem?: (item: Item) => ItemView;
  renderHeading?: (item: Item, previous: Item | undefined) => ReactNode;
  renderMenuItems?: (items: readonly Item[]) => ReactNode;
  onHoldChange?: (isHeld: boolean) => void;
}

export function SelectableList<Item extends ListItem>({
  label,
  showsLabel = false,
  items,
  openId,
  getLink,
  commands,
  focusWhenEmpty,
  renderItem,
  renderHeading,
  renderMenuItems,
  onHoldChange,
}: Props<Item>) {
  const navigate = useNavigate();
  const { selection, hasSelection } = useSelection(items, openId);
  const { listRef, rowRef, createFinalFocus } = useListFocus(items, findItemLink, focusWhenEmpty);
  const [menu] = useState(() => Menu.createHandle());
  const [menuTarget, setMenuTarget] = useState<MenuTarget<Item>>();
  const [menuOpen, setMenuOpen] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const isHeld = isHovered || hasSelection;

  useEffect(() => onHoldChange?.(isHeld), [onHoldChange, isHeld]);

  function getSelectedItems() {
    const { ids } = selection.get();
    return items.filter(({ id }) => ids.has(id));
  }

  function getMenuTarget(element: EventTarget | undefined): MenuTarget<Item> | undefined {
    const id = findItemId(element);
    if (id === undefined) return undefined;
    return {
      id,
      items: selection.get().ids.has(id)
        ? getSelectedItems()
        : items.filter((item) => item.id === id),
    };
  }

  function openNeighbor({ target, currentTarget, repeat }: KeyboardEvent, offset: number) {
    const index = items.findIndex(({ id }) => id === findItemId(target));
    const neighbor = items[index + offset];
    if (!neighbor) return;
    findItemLink(currentTarget, neighbor.id)?.focus();
    void navigate({ ...getLink(neighbor.id), state: { keepsFocus: true }, replace: repeat });
  }

  function handleKeyDown(event: KeyboardEvent) {
    const hasOtherModifier = event.altKey || event.shiftKey;
    const isCommand = isCommandKey(event) && !hasOtherModifier;
    const isPlain = !event.metaKey && !event.ctrlKey && !hasOtherModifier;
    const isArrow = event.key === "ArrowUp" || event.key === "ArrowDown";

    if (isArrow && isPlain && event.target instanceof HTMLAnchorElement) {
      openNeighbor(event, event.key === "ArrowUp" ? -1 : 1);
    } else if (isCommand && event.key.toLowerCase() === "a") {
      selection.selectAll();
    } else {
      const target = getMenuTarget(event.target);
      if (!target) return;
      const targets = hasSelection ? getSelectedItems() : target.items;
      const command = findCommand(event.nativeEvent, commands, targets.length);
      if (!command) return;
      command.run(targets, createFinalFocus(target.id));
    }

    event.preventDefault();
    event.stopPropagation();
  }

  const menuItems = menuTarget && (
    <>
      {renderMenuItems?.(menuTarget.items)}
      <CommandMenuItems
        commands={commands}
        count={menuTarget.items.length}
        onRun={(command) => command.run(menuTarget.items, createFinalFocus(menuTarget.id))}
      />
    </>
  );

  return (
    <>
      {items.length > 0 && (
        <ContextMenu.Root onOpenChange={setMenuOpen}>
          <ContextMenu.Trigger
            ref={listRef}
            render={<Nav.Group aria-label={label} />}
            onKeyDown={handleKeyDown}
            onPointerEnter={() => setIsHovered(true)}
            onPointerLeave={() => setIsHovered(false)}
            onContextMenu={(event) => {
              const target = getMenuTarget(event.target);
              if (target) setMenuTarget(target);
              else event.preventBaseUIHandler();
            }}
          >
            {showsLabel && <Nav.GroupLabel>{label}</Nav.GroupLabel>}
            {items.map((item, index) => (
              <Fragment key={item.id}>
                {renderHeading?.(item, items[index - 1])}
                <SelectableRow
                  ref={rowRef}
                  id={item.id}
                  name={item.name}
                  detail={item.detail}
                  view={renderItem?.(item)}
                  selection={selection}
                  isOpen={item.id === openId}
                  menu={menu}
                  menuOpen={menuOpen && menuTarget?.id === item.id}
                  getLink={getLink}
                />
              </Fragment>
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
