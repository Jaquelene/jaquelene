import { Tabs } from "@base-ui/react/tabs";
import { cn } from "cn";
import type { WithClassName } from "#ui/class-name.ts";

export const Root = Tabs.Root;
export const Panel = Tabs.Panel;

export function List({ className, ...props }: WithClassName<Tabs.List.Props>) {
  return (
    <Tabs.List
      activateOnFocus
      {...props}
      className={cn(
        "relative isolate flex w-fit outer-rounded-lg bg-canvas p-0.5 inset-ring inset-ring-line",
        className,
      )}
    />
  );
}

export function Tab({ className, ...props }: WithClassName<Tabs.Tab.Props>) {
  return (
    <Tabs.Tab
      {...props}
      className={cn(
        "flex h-7 items-center inner-rounded-0.5 px-3 font-medium text-muted transition-colors select-none hover:text-foreground data-active:text-foreground",
        className,
      )}
    />
  );
}

export function Indicator({ className, ...props }: WithClassName<Tabs.Indicator.Props>) {
  return (
    <Tabs.Indicator
      {...props}
      className={cn(
        "surface-control absolute top-(--active-tab-top) left-0 -z-1 h-(--active-tab-height) w-(--active-tab-width) translate-x-(--active-tab-left) inner-rounded-0.5 transition-[translate,width] duration-200 ease-out",
        className,
      )}
    />
  );
}
