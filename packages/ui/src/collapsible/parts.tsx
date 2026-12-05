import { Collapsible } from "@base-ui/react/collapsible";
import { cn } from "cn";
import type { ComponentProps } from "react";
import type { WithClassName } from "#ui/class-name.ts";

export const Root = Collapsible.Root;

export function Trigger({ className, ...props }: WithClassName<Collapsible.Trigger.Props>) {
  return <Collapsible.Trigger {...props} className={cn("group/collapsible", className)} />;
}

export function Summary({ className, ...props }: WithClassName<Collapsible.Trigger.Props>) {
  return (
    <Trigger
      {...props}
      className={cn(
        "interactive flex h-7 items-center gap-1 rounded-lg px-1.5 [&_svg]:size-4 [&_svg]:text-muted",
        className,
      )}
    />
  );
}

export function Indicator({ className, ...props }: ComponentProps<"span">) {
  return (
    <span
      {...props}
      aria-hidden
      className={cn(
        "inline-flex transition duration-200 group-data-panel-open/collapsible:rotate-90",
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
        "h-(--collapsible-panel-height) overflow-hidden transition-[height,opacity] duration-200 ease-emphasized data-ending-style:h-0 data-ending-style:opacity-0 data-ending-style:duration-150 data-starting-style:h-0 data-starting-style:opacity-0",
        className,
      )}
    />
  );
}
