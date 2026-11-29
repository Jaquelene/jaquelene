import { Popover } from "@base-ui/react/popover";
import { cn } from "cn";
import type { WithClassName } from "#ui/class-name.ts";
import { popupMotion } from "#ui/popup-motion.ts";

export const Root = Popover.Root;
export const Trigger = Popover.Trigger;

type ContentProps = WithClassName<Popover.Popup.Props> &
  Pick<Popover.Positioner.Props, "side" | "align">;

export function Content({ side, align, className, ...props }: ContentProps) {
  return (
    <Popover.Portal>
      <Popover.Positioner
        className="window-no-drag"
        side={side}
        align={align}
        sideOffset={6}
        collisionPadding={8}
      >
        <Popover.Popup
          {...props}
          className={cn(
            popupMotion,
            "flex max-h-(--available-height) max-w-(--available-width) origin-(--transform-origin) overflow-hidden rounded-xl bg-overlay shadow-overlay duration-100 outline-none",
            className,
          )}
        />
      </Popover.Positioner>
    </Popover.Portal>
  );
}
