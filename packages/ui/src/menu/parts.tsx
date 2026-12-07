import { Menu } from "@base-ui/react/menu";
import { cn } from "cn";
import type { ComponentProps, ReactNode } from "react";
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

export const FilterProvider = Menu.FilterProvider;
export const List = Menu.List;
export const Group = Menu.Group;

export function Input({ className, ...props }: WithClassName<Menu.Input.Props>) {
  return (
    <Menu.Input
      {...props}
      className={cn(
        "-mx-1 -mt-1 mb-1 block h-9 w-[calc(100%+0.5rem)] min-w-0 border-b border-line bg-transparent px-3.5 outline-none placeholder:text-subtle",
        className,
      )}
    />
  );
}

export function GroupLabel({ className, ...props }: WithClassName<Menu.GroupLabel.Props>) {
  return (
    <Menu.GroupLabel
      {...props}
      className={cn("flex h-7 items-center px-2.5 text-muted", className)}
    />
  );
}

export function Empty({ className, ...props }: ComponentProps<"div">) {
  return <div {...props} className={cn("flex h-8 items-center px-2.5 text-muted", className)} />;
}

export function Separator({ className, ...props }: WithClassName<Menu.Separator.Props>) {
  return <Menu.Separator {...props} className={cn("-mx-1 my-1 border-t border-line", className)} />;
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
