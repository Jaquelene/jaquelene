import MoreHorizontalIcon from "@hugeicons-pro/core-stroke-rounded/MoreHorizontalIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Menu } from "@jaquelene/ui/menu";
import { Nav } from "@jaquelene/ui/nav";
import {
  type ComponentProps,
  memo,
  type MouseEvent,
  type ReactElement,
  useSyncExternalStore,
} from "react";
import type { Selection } from "#renderer/selectable-list/selection.ts";

export function findItemId(element: EventTarget | undefined) {
  if (!(element instanceof Element)) return undefined;
  return element.closest<HTMLElement>("[data-item-id]")?.dataset.itemId;
}

interface Props {
  id: string;
  name: string;
  selection: Selection;
  isOpen: boolean;
  menu: ComponentProps<typeof Menu.Trigger>["handle"];
  menuOpen: boolean;
  renderLink: (id: string) => ReactElement;
}

export const SelectableRow = memo(function SelectableRow({
  id,
  name,
  selection,
  isOpen,
  menu,
  menuOpen,
  renderLink,
}: Props) {
  const selected = useSyncExternalStore(selection.subscribe, () => {
    const { ids } = selection.get();
    if (ids.has(id)) return true;
    return isOpen && ids.size > 0 ? false : undefined;
  });

  function handleClick(event: MouseEvent) {
    const { metaKey: toggle, shiftKey: extend } = event;
    if (!toggle && !extend) {
      selection.clear();
      return;
    }
    event.preventDefault();
    selection.select(id, { toggle, extend });
  }

  return (
    <Nav.Row active={menuOpen} data-item-id={id}>
      <Nav.Item render={renderLink(id)} selected={selected} onClick={handleClick}>
        <span className="truncate">{name}</span>
      </Nav.Item>
      <Menu.Trigger handle={menu} render={<Nav.RowAction aria-label={`Options for ${name}`} />}>
        <HugeiconsIcon icon={MoreHorizontalIcon} />
      </Menu.Trigger>
    </Nav.Row>
  );
});
