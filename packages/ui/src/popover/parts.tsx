import { Popover } from "@base-ui/react/popover";
import { cn } from "cn";
import type { WithClassName } from "#ui/class-name.ts";
import { popupMotion, popupSurface, positionerProps } from "#ui/popup.ts";

export const Root = Popover.Root;
export const Trigger = Popover.Trigger;

type ContentProps = WithClassName<Popover.Popup.Props> &
  Pick<Popover.Positioner.Props, "side" | "align" | "sideOffset">;

function Popup({ side, align = "start", sideOffset = 6, ...props }: ContentProps) {
  return (
    <Popover.Portal>
      <Popover.Positioner {...positionerProps} side={side} align={align} sideOffset={sideOffset}>
        <Popover.Popup {...props} />
      </Popover.Positioner>
    </Popover.Portal>
  );
}

export function Content({ className, ...props }: ContentProps) {
  return <Popup {...props} className={cn(popupSurface, "grid gap-4 p-4", className)} />;
}

export function Cards({ className, ...props }: ContentProps) {
  return (
    <Popup
      {...props}
      className={cn(
        popupMotion,
        "grid origin-(--transform-origin) gap-2 outline-none duration-100 *:border-transparent *:shadow-overlay",
        className,
      )}
    />
  );
}
