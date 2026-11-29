import { Menu } from "@base-ui/react/menu";
import { cn } from "cn";
import type { WithClassName } from "#ui/class-name.ts";
import { popupItem, popupSurface, positionerProps } from "#ui/popup.ts";

export const Root = Menu.Root;
export const Trigger = Menu.Trigger;

type ContentProps = WithClassName<Menu.Popup.Props> & Pick<Menu.Positioner.Props, "side" | "align">;

export function Content({ side, align = "start", className, ...props }: ContentProps) {
  return (
    <Menu.Portal>
      <Menu.Positioner {...positionerProps} side={side} align={align} sideOffset={4}>
        <Menu.Popup {...props} className={cn(popupSurface, "min-w-44 p-1", className)} />
      </Menu.Positioner>
    </Menu.Portal>
  );
}

export function Item({ className, ...props }: WithClassName<Menu.Item.Props>) {
  return <Menu.Item {...props} className={cn(popupItem, className)} />;
}
