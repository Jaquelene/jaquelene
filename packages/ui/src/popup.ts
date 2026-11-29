import { cn } from "cn";
import { popupMotion } from "#ui/popup-motion.ts";
import { quietControl } from "#ui/quiet-control.ts";

export const popupPositioning = {
  className: "window-no-drag",
  collisionPadding: 8,
} as const;

export const popupSurface = cn(
  popupMotion,
  "origin-(--transform-origin) surface-overlay rounded-xl duration-100 outline-none",
);

export const popupItem = cn(
  quietControl,
  "flex h-8 items-center gap-2.5 rounded-lg px-2.5 outline-none select-none data-selected:text-foreground [&_svg]:size-4 [&_svg]:shrink-0",
);
