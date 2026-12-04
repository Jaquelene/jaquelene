import { Menu } from "@base-ui/react/menu";
import { cn } from "cn";
import type { ReactNode } from "react";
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

const checkableItem = cn(popupItem, "data-checked:text-foreground");
const checkIndicator = "invisible ml-auto pl-4 data-checked:visible";

interface Checkable {
  indicator: ReactNode;
  children: ReactNode;
}

export function CheckboxItem({
  indicator,
  children,
  ...props
}: Omit<Menu.CheckboxItem.Props, "className" | "children"> & Checkable) {
  return (
    <Menu.CheckboxItem {...props} className={checkableItem}>
      {children}
      <Menu.CheckboxItemIndicator keepMounted className={checkIndicator}>
        {indicator}
      </Menu.CheckboxItemIndicator>
    </Menu.CheckboxItem>
  );
}

export const RadioGroup = Menu.RadioGroup;

export function RadioItem({
  indicator,
  children,
  ...props
}: Omit<Menu.RadioItem.Props, "className" | "children"> & Checkable) {
  return (
    <Menu.RadioItem {...props} className={checkableItem}>
      {children}
      <Menu.RadioItemIndicator keepMounted className={checkIndicator}>
        {indicator}
      </Menu.RadioItemIndicator>
    </Menu.RadioItem>
  );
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
