import { Collapsible } from "@base-ui/react/collapsible";
import { cn } from "cn";
import type { WithClassName } from "#ui/class-name.ts";

export const Root = Collapsible.Root;

export const Trigger = Collapsible.Trigger;

export function Summary({ className, ...props }: WithClassName<Collapsible.Trigger.Props>) {
  return (
    <Collapsible.Trigger
      {...props}
      className={cn(
        "interactive flex h-7 items-center gap-1 rounded-lg px-1.5 [&_svg]:size-4 [&_svg]:text-muted [&_svg]:transition-transform [&_svg]:duration-200 data-panel-open:[&_svg]:rotate-90",
        className,
      )}
    />
  );
}

export function Panel({ className, ...props }: WithClassName<Collapsible.Panel.Props>) {
  return (
    <Collapsible.Panel
      {...props}
      className={cn(
        "h-(--collapsible-panel-height) overflow-hidden transition-[height] duration-200 ease-out data-ending-style:h-0 data-starting-style:h-0",
        className,
      )}
    />
  );
}
