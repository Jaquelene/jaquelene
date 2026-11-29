import { Tooltip } from "@base-ui/react/tooltip";
import { cn } from "cn";
import type { ComponentProps } from "react";
import type { WithClassName } from "#ui/class-name.ts";

export const Provider = Tooltip.Provider;
export const Root = Tooltip.Root;
export const Trigger = Tooltip.Trigger;

type ContentProps = WithClassName<Tooltip.Popup.Props> &
  Pick<Tooltip.Positioner.Props, "side" | "align">;

export function Content({ side, align, className, ...props }: ContentProps) {
  return (
    <Tooltip.Portal>
      <Tooltip.Positioner side={side} align={align} sideOffset={6} collisionPadding={8}>
        <Tooltip.Popup
          {...props}
          className={cn(
            "flex origin-(--transform-origin) items-center gap-2 rounded-md border border-line bg-raised px-2 py-1 text-xs font-medium shadow-md transition-[opacity,scale] duration-100 ease-out data-ending-style:scale-95 data-ending-style:opacity-0 data-instant:transition-none data-starting-style:scale-95 data-starting-style:opacity-0 motion-reduce:transition-none",
            className,
          )}
        />
      </Tooltip.Positioner>
    </Tooltip.Portal>
  );
}

export function Shortcut({ className, ...props }: ComponentProps<"kbd">) {
  return (
    <kbd
      {...props}
      className={cn(
        "grid h-4 min-w-4 place-items-center rounded-sm bg-selected px-1 font-sans text-muted",
        className,
      )}
    />
  );
}
