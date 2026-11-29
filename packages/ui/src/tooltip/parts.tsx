import { Tooltip } from "@base-ui/react/tooltip";
import { cn } from "cn";
import type { ComponentProps } from "react";
import type { WithClassName } from "#ui/class-name.ts";
import { popupMotion } from "#ui/popup-motion.ts";

export const Provider = Tooltip.Provider;
export const Root = Tooltip.Root;
export const Trigger = Tooltip.Trigger;

type ContentProps = WithClassName<Tooltip.Popup.Props> & Pick<Tooltip.Positioner.Props, "side">;

export function Content({ side, className, ...props }: ContentProps) {
  return (
    <Tooltip.Portal>
      <Tooltip.Positioner side={side} sideOffset={6} collisionPadding={8}>
        <Tooltip.Popup
          {...props}
          className={cn(
            popupMotion,
            "flex origin-(--transform-origin) items-center gap-2 rounded-md border border-line bg-raised px-2 py-1 text-xs font-medium shadow-md duration-100 ease-out data-instant:transition-none",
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
