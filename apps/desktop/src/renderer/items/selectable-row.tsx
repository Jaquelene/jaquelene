import MoreHorizontalIcon from "@hugeicons-pro/core-stroke-rounded/MoreHorizontalIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { isCommandKey } from "@jaquelene/ui/keyboard";
import { Menu } from "@jaquelene/ui/menu";
import { Nav } from "@jaquelene/ui/nav";
import { Link, type LinkProps } from "@tanstack/react-router";
import { type ComponentProps, memo, type MouseEvent, type ReactNode, type Ref } from "react";
import type { ItemView, ListItem } from "#renderer/items/list-item.ts";
import type { Selection } from "#renderer/items/selection.ts";
import { useStoreSelection } from "#renderer/store.ts";

export function findItemId(element: EventTarget | undefined) {
  if (!(element instanceof Element)) return undefined;
  return element.closest<HTMLElement>("[data-item-id]")?.dataset.itemId;
}

export function findItemLink(container: Element, id: string) {
  return container.querySelector<HTMLElement>(`[data-item-id="${CSS.escape(id)}"] > a`);
}

interface Props<Item extends ListItem> {
  ref: Ref<HTMLDivElement>;
  item: Item;
  renderItem: ((item: Item) => ItemView) | undefined;
  selection: Selection;
  isOpen: boolean;
  menu: ComponentProps<typeof Menu.Trigger>["handle"];
  menuOpen: boolean;
  getLink: (id: string) => LinkProps;
}

export const SelectableRow = memo(function SelectableRow<Item extends ListItem>({
  ref,
  item,
  renderItem,
  selection,
  isOpen,
  menu,
  menuOpen,
  getLink,
}: Props<Item>) {
  const { id, name, detail } = item;
  const view = renderItem?.(item);
  const selected = useStoreSelection(selection, ({ ids }) => {
    if (ids.has(id)) return true;
    return isOpen && ids.size > 0 ? false : undefined;
  });

  function handleClick(event: MouseEvent) {
    const toggle = isCommandKey(event);
    const extend = event.shiftKey;
    if (!toggle && !extend) {
      selection.clear();
      return;
    }
    event.preventDefault();
    selection.select(id, { toggle, extend });
  }

  return (
    <Nav.Row ref={ref} active={menuOpen} data-item-id={id}>
      <Nav.Item
        render={<Link {...getLink(id)} />}
        selected={selected}
        className={view?.className}
        onClick={handleClick}
      >
        {view?.content ?? <span className="truncate">{name}</span>}
      </Nav.Item>
      {detail && (
        <span className="pointer-events-none absolute inset-y-0 right-2 flex items-center text-xs text-muted tabular-nums transition-opacity parent-engaged:opacity-0">
          {detail}
        </span>
      )}
      <Menu.Trigger handle={menu} render={<Nav.RowAction aria-label={`Options for ${name}`} />}>
        <HugeiconsIcon icon={MoreHorizontalIcon} />
      </Menu.Trigger>
    </Nav.Row>
  );
}) as <Item extends ListItem>(props: Props<Item>) => ReactNode;
