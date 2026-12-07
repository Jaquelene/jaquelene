import { Menu } from "@base-ui/react/menu";
import { cn } from "cn";
import type { ComponentProps, ReactNode } from "react";
import type { WithClassName } from "#ui/class-name.ts";
import { Body, type BodyChildren, Filter, type Search } from "#ui/menu/filter.tsx";
import { menuSurface, popupItem, positionerProps } from "#ui/popup.ts";

export function Root<Payload>({
  search,
  onOpenChange,
  ...props
}: Menu.Root.Props<Payload> & { search?: Search }) {
  return (
    <Filter search={search} onOpenChange={onOpenChange}>
      {(resetOnOpen) => <Menu.Root<Payload> {...props} onOpenChange={resetOnOpen} />}
    </Filter>
  );
}

export const Trigger = Menu.Trigger;
export const createHandle = Menu.createHandle;

type ContentProps = Omit<WithClassName<Menu.Popup.Props>, "children"> &
  Pick<Menu.Positioner.Props, "side" | "align"> & { children: BodyChildren };

export function Content({ side, align = "start", className, children, ...props }: ContentProps) {
  return (
    <Menu.Portal>
      <Menu.Positioner {...positionerProps} side={side} align={align} sideOffset={4}>
        <Menu.Popup {...props} className={cn(menuSurface, className)}>
          <Body>{children}</Body>
        </Menu.Popup>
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

export const Group = Menu.Group;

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
  return (
    <Menu.Separator
      {...props}
      className={cn("-mx-1 my-1 border-t border-line group-data-filtering/list:hidden", className)}
    />
  );
}

export function SubmenuRoot({
  search,
  onOpenChange,
  ...props
}: Menu.SubmenuRoot.Props & { search?: Search }) {
  return (
    <Filter search={search} onOpenChange={onOpenChange}>
      {(resetOnOpen) => <Menu.SubmenuRoot {...props} onOpenChange={resetOnOpen} />}
    </Filter>
  );
}

export function SubmenuTrigger({ className, ...props }: WithClassName<Menu.SubmenuTrigger.Props>) {
  return (
    <Menu.SubmenuTrigger
      {...props}
      className={cn(popupItem, "data-popup-open:wash data-popup-open:text-foreground", className)}
    />
  );
}
