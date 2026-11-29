import { cn } from "cn";
import { quietControl } from "#ui/control.ts";

export const popupMotion =
  "transition-[opacity,scale] data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0";

export const positionerProps = {
  className: "window-no-drag",
  collisionPadding: 8,
} as const;

export const popupSurface = cn(
  popupMotion,
  "surface-overlay origin-(--transform-origin) rounded-xl duration-100 outline-none",
);

export const popupItem = cn(
  quietControl,
  "flex h-8 items-center gap-2.5 rounded-lg px-2.5 outline-none select-none data-selected:text-foreground [&_svg]:size-4 [&_svg]:shrink-0",
);
