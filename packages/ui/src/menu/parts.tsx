import { Menu } from "@base-ui/react/menu";
import { cn } from "cn";
import type { WithClassName } from "#ui/class-name.ts";
import { popupItem, popupPositioning, popupSurface } from "#ui/popup.ts";

export const Root = Menu.Root;
export const Trigger = Menu.Trigger;

export function Content({ className, ...props }: WithClassName<Menu.Popup.Props>) {
  return (
    <Menu.Portal>
      <Menu.Positioner {...popupPositioning} align="end" sideOffset={4}>
        <Menu.Popup {...props} className={cn(popupSurface, "min-w-44 p-1", className)} />
      </Menu.Positioner>
    </Menu.Portal>
  );
}

export function Item({ className, ...props }: WithClassName<Menu.Item.Props>) {
  return <Menu.Item {...props} className={cn(popupItem, className)} />;
}
