import { Menu } from "@base-ui/react/menu";
import { cn } from "cn";
import type { WithClassName } from "#ui/class-name.ts";
import { menuSurface, popupItem, positionerProps } from "#ui/popup.ts";

export const Root = Menu.Root;
export const Trigger = Menu.Trigger;
export const createHandle = Menu.createHandle;

type ContentProps = WithClassName<Menu.Popup.Props> & Pick<Menu.Positioner.Props, "side" | "align">;

export function Content({ side, align = "start", className, ...props }: ContentProps) {
  return (
    <Menu.Portal>
      <Menu.Positioner {...positionerProps} side={side} align={align} sideOffset={4}>
        <Menu.Popup {...props} className={cn(menuSurface, className)} />
      </Menu.Positioner>
    </Menu.Portal>
  );
}

export function Item({ className, ...props }: WithClassName<Menu.Item.Props>) {
  return <Menu.Item {...props} className={cn(popupItem, className)} />;
}

export function CheckboxItem({ className, ...props }: WithClassName<Menu.CheckboxItem.Props>) {
  return <Menu.CheckboxItem {...props} className={cn(popupItem, className)} />;
}

export const CheckboxItemIndicator = Menu.CheckboxItemIndicator;

export const RadioGroup = Menu.RadioGroup;

export function RadioItem({ className, ...props }: WithClassName<Menu.RadioItem.Props>) {
  return <Menu.RadioItem {...props} className={cn(popupItem, className)} />;
}

export const RadioItemIndicator = Menu.RadioItemIndicator;

export function Separator({ className, ...props }: WithClassName<Menu.Separator.Props>) {
  return <Menu.Separator {...props} className={cn("mx-2.5 my-1 h-px bg-line", className)} />;
}

export const SubmenuRoot = Menu.SubmenuRoot;

export function SubmenuTrigger({ className, ...props }: WithClassName<Menu.SubmenuTrigger.Props>) {
  return (
    <Menu.SubmenuTrigger
      {...props}
      className={cn(popupItem, "data-popup-open:wash data-popup-open:text-foreground", className)}
    />
  );
}
